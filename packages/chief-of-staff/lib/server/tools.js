import { resolve as resolvePath } from 'node:path'
import { triageWorkerNotesForSynthesis } from '../decision-model.js'
import { PR_AUTO_HEAL_MODES } from '../pr-watch.js'
import {
  AUTO_DONE_POLICIES,
  AUTO_RELAY_DENIED_TOOLS,
  AUTO_RELAY_MAX_VERIFY_CALLS,
  AUTO_RELAY_SCOPED_FS_TOOLS,
  CONSULT_SENSITIVE_PATH_RE,
  CONSULT_SIDECHAT_ALLOWED_TOOLS,
  DEFAULT_INSPECT_EVENTS,
  DEFAULT_INSPECT_MAX_CHARS,
  DESK_MAIL_BODY_MAX,
  DESK_MAIL_DELIVERIES,
  DESK_MAIL_KINDS,
  DESK_MAIL_SUBJECT_MAX,
  DESK_SCOPES,
  DISPATCH_GRANT_TIERS,
  EXECUTION_TARGET_VALUES,
  findDeskByActiveSession,
  findDeskById,
  isConsultSensitivePath,
  LOOP_DENIED_TOOLS,
  MAX_ACP_MODE_LEN,
  MAX_ENGINE_LEN,
  MAX_INSPECT_EVENTS,
  MAX_INSPECT_MAX_CHARS,
  MAX_INSPECT_NEIGHBORS,
  MIN_INSPECT_MAX_CHARS,
  READ_ONLY_WORKER_DENIED_TOOLS,
  WORKER_TIERS,
} from '../state.js'
import { SUBSCRIPTION_ACTIONS, SUBSCRIPTION_SOURCES } from '../subscriptions.js'
import { COS_TOOLS, CosHttpError, WATCH_VALUES } from './parsers.js'

export function registerCosTools(cosRt) {
  const { ctx, trackedWorkersBySession, pendingConsultBySession, store } = cosRt

  ctx.inject(['tools'], toolCtx => {
    toolCtx.effect(() => toolCtx.on('tools/pre-execute', async (exec, next) => {
      if (await cosRt.isWikiAuditProtectedExec(exec)) {
        return {
          kind: 'deny',
          reason: 'WIKI_AUDIT_PROTECTED: External Wiki history and retired indexes are host-managed and cannot be modified by tools.',
        }
      }
      const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? ''
      const trackedWorker = sid ? trackedWorkersBySession.get(sid) : null
      if (trackedWorker?.grantTier === 'read_only' && READ_ONLY_WORKER_DENIED_TOOLS.has(exec.name)) {
        const wArgs = exec.arguments ?? exec.args ?? {}
        const targetPath = String(wArgs.path ?? wArgs.file_path ?? wArgs.filePath ?? wArgs.file ?? '')
        const allowExempt = exec.name !== 'board_write' && (
          cosRt.isWorkerNotesTarget(trackedWorker.deskId, targetPath)
          || await cosRt.isSessionScratchTarget(sid, targetPath)
        )
        if (!allowExempt) {
          return {
            kind: 'deny',
            reason: 'READ_ONLY_WORKER_WRITE_DENIED: This worker session was dispatched with grantTier "read_only" (writePaths: []). Do not edit repository files or board cards; return your findings in chat only.',
          }
        }
      }
      let modeEntry = sid ? cosRt.getActiveTurnMode(sid) : null
      if (!modeEntry && sid && pendingConsultBySession.has(sid)) {
        const pendingConsult = pendingConsultBySession.get(sid)
        if (pendingConsult && Date.now() <= pendingConsult.expiresAt) {
          cosRt.setActiveTurnMode(
            sid,
            'consult-sidechat',
            pendingConsult.deskId,
            [],
            null,
            { consult: pendingConsult.consult },
          )
          modeEntry = cosRt.getActiveTurnMode(sid)
        } else {
          pendingConsultBySession.delete(sid)
        }
      }
      if (modeEntry?.mode === 'reply-only') {
        return {
          kind: 'deny',
          reason: 'REPLY_ONLY: This turn runs without tools; respond directly without calling any tools.',
        }
      }
      if (modeEntry?.mode === 'consult-sidechat') {
        const args = exec.arguments ?? exec.args ?? {}
        const toolAllowed = CONSULT_SIDECHAT_ALLOWED_TOOLS.has(exec.name)
          && (exec.name !== 'cos_wiki' || ['index', 'read', 'notes'].includes(args.action))
        const rawPathArg = String(args.path ?? args.page ?? args.file ?? '')
        const rawGlobArg = String(args.glob ?? (exec.name === 'find' ? (args.pattern ?? '') : ''))
        const sensitiveHit = isConsultSensitivePath(rawPathArg)
          || isConsultSensitivePath(rawGlobArg)
          || (rawGlobArg && CONSULT_SENSITIVE_PATH_RE.test(rawGlobArg))
        let scopeDenied = false
        if (toolAllowed && !sensitiveHit && AUTO_RELAY_SCOPED_FS_TOOLS.has(exec.name)) {
          const targetDeskId = modeEntry.deskId
          if (!targetDeskId) {
            scopeDenied = true
          } else {
            const targetDesk = findDeskById(cosRt.registry, targetDeskId)
            const check = await cosRt.validateScopedReadOnlyTool({
              exec,
              baseCwd: targetDesk?.cwd || process.cwd(),
              allowedRoots: [
                resolvePath(store.deskWikiDirOf(targetDeskId)),
                resolvePath(store.deskWorkerNotesDir(targetDeskId)),
              ],
            })
            if (!check.ok) scopeDenied = true
          }
        }
        if (!toolAllowed || sensitiveHit || scopeDenied) {
          return {
            kind: 'deny',
            reason: `CONSULT_SIDECHAT_READONLY: Tool "${exec.name}" or sensitive path is host-blocked in read-only peer consult side chats.`,
          }
        }
        return next()
      }
      const hasL2CosDispatchGrant = (
        modeEntry?.mode === 'auto-relay'
        || (modeEntry?.mode === 'loop' && modeEntry.loopMode === 'autonomy_l2')
      )
        && exec.name === 'cos_dispatch'
        && Boolean(modeEntry.dispatchGrant)
      if (modeEntry?.mode === 'auto-relay') {
        const args = exec.arguments ?? exec.args ?? {}
        if (modeEntry.hardDenied || modeEntry.denied) {
          return {
            kind: 'deny',
            reason: 'AUTO_RELAY_READONLY: Stop. Do not retry or seek logs. Use the card summary or request human review. This is not a worker failure.',
          }
        }
        const isScopedFs = AUTO_RELAY_SCOPED_FS_TOOLS.has(exec.name)
        const isVerifyCall = exec.name === 'cos_worker_inspect' || exec.name === 'board_read' || isScopedFs
        const directlyAllowed = hasL2CosDispatchGrant || (!AUTO_RELAY_DENIED_TOOLS.has(exec.name) && (
          exec.name === 'cos_overview'
          || exec.name === 'cos_worker_inspect'
          || (exec.name === 'board_read' && ['get', 'list', 'summary'].includes(args.action))
          || (exec.name === 'cos_wiki' && ['index', 'read', 'notes'].includes(args.action))
          || (exec.name === 'cos_pr_watch' && args.action === 'list')
          || (exec.name === 'cos_desk_send' && args.kind === 'reply' && modeEntry.deliveredInboxIds?.includes(args.replyToId))
          || isScopedFs
        ))
        if (!directlyAllowed) {
          modeEntry.hardDenied = true
          return {
            kind: 'deny',
            reason: 'AUTO_RELAY_READONLY: Stop. Do not retry or seek logs. Use the card summary or request human review. This is not a worker failure.',
          }
        }
        if (isVerifyCall) {
          const curCalls = Number.isInteger(modeEntry.verifyCallCount) ? modeEntry.verifyCallCount : 0
          if (curCalls >= AUTO_RELAY_MAX_VERIFY_CALLS) {
            return {
              kind: 'deny',
              reason: `AUTO_RELAY_VERIFY_BUDGET_EXCEEDED: Read-only verification budget (${AUTO_RELAY_MAX_VERIFY_CALLS}) reached; summarize verified and unverified facts now.`,
            }
          }
        }
        if (isScopedFs) {
          const allowedRoots = await cosRt.resolveAutoRelayAllowedRoots(modeEntry.deskId, modeEntry.deliveredInboxIds)
          const deskBase = findDeskById(cosRt.registry, modeEntry.deskId)?.cwd || exec?.agent?.session?.header?.cwd || process.cwd()
          const scopeCheck = await cosRt.validateScopedReadOnlyTool({
            exec,
            allowedRoots,
            baseCwd: deskBase,
          })
          if (!scopeCheck.ok) {
            modeEntry.hardDenied = true
            return {
              kind: 'deny',
              reason: `AUTO_RELAY_READONLY: Read path denied (${scopeCheck.reason}). Stop. Use the structured receipt or request human review.`,
            }
          }
        }
        if (isVerifyCall) {
          modeEntry.verifyCallCount = (Number.isInteger(modeEntry.verifyCallCount) ? modeEntry.verifyCallCount : 0) + 1
        }
      }
      if (
        modeEntry?.mode === 'loop'
        && (
          LOOP_DENIED_TOOLS.has(exec.name)
          || (exec.name === 'cos_pr_watch' && (exec.arguments?.action ?? exec.args?.action) !== 'list')
          || (exec.name === 'cos_wiki' && ['forget', 'undo'].includes(exec.arguments?.action ?? exec.args?.action))
        )
        && !hasL2CosDispatchGrant
      ) {
        return {
          kind: 'deny',
          reason: exec.name === 'cos_dispatch'
            ? 'LOOP_REPORT_ONLY: This loop runs in report_only mode (or lacks a valid L2 project whitelist); cos_dispatch is host-blocked. Propose actions via an L3 Action Card or a decision brief submitted with cos_artifact.'
            : `LOOP_GUARDRAIL_DENIED: Tool "${exec.name}" is host-blocked during scheduled loop turns.`,
        }
      }
      if (COS_TOOLS.has(exec.name)) {
        const ownerDesk = sid ? findDeskByActiveSession(cosRt.registry, sid) : null
        if (!ownerDesk) {
          return {
            kind: 'deny',
            reason: 'COS_SCOPE_DENIED: Chief of Staff orchestration tools are restricted to an active Chief of Staff desk session.',
          }
        }
        if (exec.name === 'cos_dispatch') {
          const depth = cosRt.getTaskBoard()?.getDispatchMeta?.(sid)?.dispatchDepth ?? 0
          if (depth >= ownerDesk.maxDispatchDepth) {
            return {
              kind: 'deny',
              reason: `nested_worker_depth_exceeded: depth ${depth + 1} exceeds host limit ${ownerDesk.maxDispatchDepth}`,
            }
          }
          if (hasL2CosDispatchGrant) {
            const rawArgs = exec.arguments && typeof exec.arguments === 'object'
              ? exec.arguments
              : (exec.args && typeof exec.args === 'object' ? exec.args : {})
            const l2Check = await cosRt.validateL2DispatchGuardrails({
              grant: modeEntry.dispatchGrant,
              targetDesk: ownerDesk,
              opts: rawArgs,
              callerSessionId: sid,
            })
            if (!l2Check.ok) {
              if (modeEntry.mode === 'auto-relay') modeEntry.hardDenied = true
              return {
                kind: 'deny',
                reason: l2Check.message,
              }
            }
          }
        }
      }
      const result = await next()
      if (result?.kind === 'deny' && modeEntry?.mode === 'auto-relay' && !String(result.reason ?? '').startsWith('AUTO_RELAY_VERIFY_BUDGET_EXCEEDED')) {
        modeEntry.hardDenied = true
      }
      return result
    }), 'chief-of-staff: host tool guard')

    toolCtx.effect(() => {
      const eventHost = typeof toolCtx?.on === 'function' ? toolCtx : ctx
      const offCreated = typeof eventHost?.on === 'function'
        ? eventHost.on('agent/created', ({ agent }) => cosRt.syncCosToolScopeForAgent(agent))
        : null
      const offDisposed = typeof eventHost?.on === 'function'
        ? eventHost.on('agent/disposed', ({ agent }) => cosRt.releaseCosToolRestriction(agent))
        : null
      cosRt.syncCosToolScopes()
      return () => {
        try { offCreated?.() } catch {}
        try { offDisposed?.() } catch {}
        for (const dispose of cosRt.cosToolRestrictions.values()) {
          try { dispose() } catch {}
        }
        cosRt.cosToolRestrictions.clear()
      }
    }, 'chief-of-staff: scope cos_* tools to active desk sessions')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_overview',
      host: 'independent',
      description: 'Read live radar scoped strictly to the current Chief of Staff desk: needs-attention items, unblocked todo tasks, running workers, idle-started tasks, ready items, unconsumed inbox delta, availableEngines (DSH and ACP CLI providers), peer desks (peers[]), associated host schedules (schedules[]), declarative loops (loops[] with playbook & mode & autoShift), due routines, retro candidates, and desk Wiki index.',
      isConcurrencySafe: () => true,
      parameters: { type: 'object', properties: {}, additionalProperties: false },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(_args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        const desk = cosRt.resolveTargetDesk({}, sid)
        return cosRt.buildOverviewForDesk(desk.id)
      },
    }), 'chief-of-staff: cos_overview tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_dispatch',
      host: 'independent',
      description: 'Dispatch a task-bound Kanban worker for deliverable changes, verifications, fault/bug root-cause analysis, repo source research, UI/interaction/architecture design, or cross-tool/multi-config/host resource inventory from the current Chief of Staff desk (routed to project or desk cwd with logical desk ownership across shifts). Never substitute dsh_agents (spawn_agent) for these workloads; when an external CLI engine is needed, pass engine directly to cos_dispatch (see availableEngines in cos_overview). Pass concise context pointers in brief rather than pasting full docs.',
      parameters: {
        type: 'object',
        properties: {
          taskId: { type: 'string', description: 'Existing task id or identifier (e.g. NA-12).' },
          title: { type: 'string', description: 'Create a new task with this title when taskId is omitted.' },
          description: { type: 'string', description: 'Spec body when creating a new task.' },
          project: { type: 'string', description: 'Project id, key, or name (defaults to desk defaultProjectId).' },
          priority: { type: 'string', enum: ['urgent', 'high', 'medium', 'low', 'none'] },
          brief: { type: 'string', description: 'Concise kickoff prompt with context pointers (wiki paths, files, goal, ruled-out items).' },
          readPaths: { type: 'array', maxItems: 32, items: { type: 'string', maxLength: 256 }, description: 'Planned input paths, relative to the project. Does not grant access.' },
          writePaths: { type: 'array', maxItems: 32, items: { type: 'string', maxLength: 256 }, description: 'Planned edit paths, relative to the project. Does not grant access; use [] for read-only work.' },
          skills: {
            type: 'array',
            items: { type: 'string' },
            description: 'Optional kebab-case skill names to prepend as /<name> on line 1 of brief (omit to inherit desk skillsHint; pass [] to skip skill injection).',
          },
          watch: { type: 'string', enum: WATCH_VALUES, description: 'Inherits dispatchDefaults.watch (default notify). Notify requests a single read-only desk relay on completion; inbox tracks it passively. Desk wake policy still applies.' },
          roleId: { type: 'string', description: 'Optional role id to assign to the worker session.' },
          useWorktree: { type: 'boolean', description: 'Launch worker in an isolated git worktree (defaults to desk dispatchDefaults.useWorktree).' },
          branchName: { type: 'string', description: 'Optional branch name when useWorktree is true (defaults to desk dispatchDefaults.branchPrefix if configured).' },
          baseRef: { type: 'string', description: 'Optional git base ref when useWorktree is true (defaults to desk dispatchDefaults.baseRef).' },
          executionTarget: {
            type: 'string',
            enum: EXECUTION_TARGET_VALUES,
            description: 'Optional execution target: local_worktree, local_direct, compute_cloud (when dsh-compute is active), or herdr_ssh (when dsh-herdr has SSH machines).',
          },
          targetHost: { type: 'string', maxLength: 120, description: 'Optional remote host id/label when executionTarget is compute_cloud or herdr_ssh.' },
          force: { type: 'boolean', description: 'Override unmet prerequisite dependencies (unmet_dependencies) and dispatch anyway.' },
          allowDuplicate: { type: 'boolean', description: 'Allow dispatching another worker even when this task already has an active worker.' },
          idempotencyKey: { type: 'string', maxLength: 160, description: 'Optional desk-scoped retry key (60s window). Reuse only for the same task and parameters. Use a new key for intentional repeat work.' },
          workerTier: {
            type: 'string',
            enum: WORKER_TIERS,
            description: 'Optional worker tier override. Otherwise use the recommendation: workerTierReason risk (high risk or broad scope), unclear (unclear scope or acceptance) and control (comparison group) use default; local (bounded, verifiable edit) uses fast with default fallback. Explicit modelSelection takes precedence.',
          },
          engine: {
            type: 'string',
            maxLength: MAX_ENGINE_LEN,
            description: 'Optional execution engine: "dsh" or an ACP provider id/route from availableEngines in cos_overview (e.g. "claude-code", "codex", "grok-build", "pi"). Explicit modelSelection takes precedence.',
          },
          acpModeId: {
            type: 'string',
            maxLength: MAX_ACP_MODE_LEN,
            description: 'Optional ACP execution mode override (e.g. "plan", "accept-edits", "default"). Implicit bypass/yolo is blocked unless desk dispatchDefaults.allowAcpBypass is enabled.',
          },
          grantTier: {
            type: 'string',
            enum: DISPATCH_GRANT_TIERS,
            description: 'Optional dispatch capability tier: read_only (writePaths: [], auto-closes to Done when verified clean), edit_verify (default, uncommitted edits + checks), edit_commit (owner combo grant adding local commit), edit_commit_push (owner combo grant adding non-force push, auto-closes to Done when cleanly pushed).',
          },
          allowedBranch: {
            type: 'string',
            maxLength: 128,
            description: 'Authorized target git branch for edit_commit_push (required when useWorktree is false).',
          },
          grantReason: {
            type: 'string',
            maxLength: 160,
            description: 'Concise citation of the owner authorization in this turn (required when invoking edit_commit or edit_commit_push outside an Action Card).',
          },
          autoDonePolicy: {
            type: 'string',
            enum: AUTO_DONE_POLICIES,
            description: 'Optional host auto-close policy override: auto (default), review_only, or off.',
          },
          allowCardReceipt: {
            type: 'boolean',
            description: 'Optional override for whether the worker is authorized to post a task-board card receipt.',
          },
          allowServiceRestart: {
            type: 'boolean',
            description: 'Owner combo grant flag allowing local service/plugin restart verification.',
          },
          modelSelection: {
            type: 'object',
            properties: {
              provider: { type: 'string' },
              model: { type: 'string' },
              reasoningEffort: { type: 'string' },
            },
            required: ['provider', 'model'],
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        try {
          return await cosRt.dispatchTask(args ?? {}, sid)
        } catch (err) {
          if (
            err instanceof CosHttpError
            && (
              err.code === 'unmet_dependencies'
              || err.code === 'changed'
              || err.code === 'project_mismatch'
              || err.code === 'idempotency_conflict'
              || err.code === 'dispatch_outcome_unknown'
              || err.code === 'dispatch_precondition_failed'
              || err.code === 'duplicate_active_dispatch'
              || err.code === 'max_concurrent_workers_exceeded'
              || err.code === 'max_dispatches_per_run_exceeded'
              || err.code === 'l2_grant_project_denied'
              || err.code === 'l2_grant_force_denied'
              || err.code === 'l2_grant_worktree_required'
              || err.code === 'l2_grant_cwd_denied'
              || err.code === 'l2_grant_desk_mismatch'
              || err.code === 'l2_grant_engine_denied'
              || err.code === 'acp_engine_unavailable'
              || err.code === 'invalid_acp_mode'
              || err.code === 'invalid_engine'
              || err.code === 'invalid_model_selection'
              || err.code === 'acp_bypass_denied'
              || err.code === 'ROUTER_FROZEN'
              || err.code === 'auto_relay_readonly'
              || err.code === 'loop_report_only'
              || err.code === 'reply_only_blocked'
              || err.code === 'invalid_grant_tier'
              || err.code === 'invalid_allowed_branch'
              || err.code === 'invalid_grant_scope'
              || err.code === 'invalid_auto_done_policy'
              || err.code === 'combo_grant_owner_only'
              || err.code === 'combo_grant_judge_denied'
              || err.code === 'combo_grant_requires_action_card'
              || err.code === 'combo_grant_reason_required'
              || err.code === 'combo_grant_branch_required'
            )
          ) {
            return {
              ok: false,
              error: err.code,
              code: err.code,
              message: err.message,
              ...err.extra,
            }
          }
          throw err
        }
      },
    }), 'chief-of-staff: cos_dispatch tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_steer',
      host: 'independent',
      description: 'Steer, follow up with, or immediately interrupt a dispatched worker session whitelisted in the current Chief of Staff desk (behavior: followup, steer, or interrupt; omit message with interrupt for pure abort).',
      parameters: {
        type: 'object',
        properties: {
          taskId: { type: 'string', description: 'Task id or identifier dispatched by this desk.' },
          sessionId: { type: 'string', description: 'Explicit whitelisted worker session id.' },
          message: { type: 'string', description: 'Instruction for the worker (required for followup/steer; optional for interrupt, omit for pure emergency stop).' },
          behavior: {
            type: 'string',
            enum: ['followup', 'steer', 'interrupt'],
            description: 'Delivery mode: followup (default, queue for next turn), steer (inject into running turn when supported), or interrupt (cancel active turn and clear pending queue, optionally queue message immediately).',
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        await cosRt.ensureReady()
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        const ownerDesk = sid ? findDeskByActiveSession(cosRt.registry, sid) : null
        if (!ownerDesk) {
          throw new CosHttpError(
            'COS_SCOPE_DENIED: cos_steer is restricted to an active Chief of Staff desk session.',
            403,
            'cos_scope_denied',
          )
        }
        const raw = args && typeof args === 'object' ? args : {}
        return cosRt.steerWorker({
          deskId: ownerDesk.id,
          ...(raw.taskId !== undefined ? { taskId: raw.taskId } : {}),
          ...(raw.sessionId !== undefined ? { sessionId: raw.sessionId } : {}),
          ...(raw.message !== undefined ? { message: raw.message } : {}),
          ...(raw.behavior !== undefined ? { behavior: raw.behavior } : {}),
        }, sid)
      },
    }), 'chief-of-staff: cos_steer tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_shift',
      host: 'independent',
      description: 'Rotate the current Chief of Staff desk to a fresh clean session while handing over all in-flight dispatched workers and carrying concise desk digest + Wiki index pointer.',
      parameters: {
        type: 'object',
        properties: {
          handoffNote: { type: 'string', description: 'Short handoff note for the incoming shift.' },
          modelSelection: {
            type: 'object',
            description: 'Optional model override for the incoming shift session (overrides desk default and previous shift model).',
            properties: {
              provider: { type: 'string' },
              model: { type: 'string' },
              reasoningEffort: { type: 'string' },
            },
            required: ['provider', 'model'],
            additionalProperties: false,
          },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return cosRt.shiftDesk({
          handoffNote: args?.handoffNote ?? '',
          sendKickoff: true,
          ...(args?.modelSelection !== undefined ? { modelSelection: args.modelSelection } : {}),
        }, sid)
      },
    }), 'chief-of-staff: cos_shift tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_wiki',
      host: 'independent',
      description: 'Read, ingest dated/commit-cited claims, apply host-validated tidy-up plans, forget retired facts, or inspect/undo external Wiki history in the current desk isolated Wiki.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['index', 'read', 'ingest', 'lint_preview', 'apply_tidy_up', 'forget', 'history', 'undo', 'notes', 'synthesize_notes'] },
          page: { type: 'string', description: 'Relative markdown path under desk wiki/ (e.g. decisions/architecture.md).' },
          title: { type: 'string' },
          claim: { type: 'string' },
          date: { type: 'string', description: 'YYYY-MM-DD' },
          commitRef: { type: 'string', description: 'e.g. dsh-plugins@abc1234' },
          keep: { type: 'boolean' },
          summaryForIndex: { type: 'string' },
          dismissRetroSessionId: { type: 'string', description: 'Optional worker sessionId whose retro_candidate entry should be dismissed when ingesting into retros/.' },
          expectedRev: { type: 'string' },
          ops: { type: 'array', items: { type: 'object' } },
          line: { type: 'integer', description: '1-based line number for action=forget.' },
          hash: { type: 'string', description: 'Line short hash from numbered index for action=forget.' },
          fact: { type: 'string', description: 'Unique exact substring locator for action=forget.' },
          reason: { type: 'string', description: 'Reason for forgetting a fact (required for action=forget).' },
          limit: { type: 'integer', description: 'Max records for action=history (default 20, max 50).' },
          historyId: { type: 'string', description: 'History record id for action=undo.' },
          fileNames: { type: 'array', items: { type: 'string' }, description: 'Worker note filenames to archive after synthesizing into wiki (for action=synthesize_notes).' },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        const desk = cosRt.resolveTargetDesk({}, sid)
        switch (args?.action) {
          case 'index':
            return store.readWikiIndex(desk.id, desk.name)
          case 'read':
            return store.readWikiPage(desk.id, args.page)
          case 'ingest': {
            const out = await cosRt.ingestWikiForDesk(desk.id, args, {
              actor: cosRt.resolveWikiActor({ sessionId: sid, dismissRetroSessionId: args.dismissRetroSessionId, action: 'ingest' }),
              forceReadd: false,
            })
            if (out?.ok !== false) {
              cosRt.cachedFullState = null
              cosRt.bumpRuntimeMetaRev()
            }
            return out
          }
          case 'lint_preview':
            return cosRt.runReplyOnlyWikiLint(desk)
          case 'apply_tidy_up': {
            const out = await store.applyWikiTidyUp(desk.id, {
              expectedRev: args.expectedRev,
              ops: args.ops,
              actor: cosRt.resolveWikiActor({ sessionId: sid, action: 'apply_tidy_up' }),
              allowRetire: false,
              allowKeep: false,
              forceReadd: false,
            })
            if (out?.ok !== false && out?.changed !== false) {
              cosRt.cachedFullState = null
              cosRt.bumpRuntimeMetaRev()
            }
            return out
          }
          case 'forget': {
            const out = await store.forgetWikiEntry(desk.id, {
              page: args.page || 'index.md',
              line: args.line,
              hash: args.hash,
              fact: args.fact,
              reason: args.reason,
              expectedRev: args.expectedRev,
              actor: cosRt.resolveWikiActor({ sessionId: sid, action: 'forget' }),
              allowKeep: false,
            })
            if (out?.ok !== false) {
              cosRt.cachedFullState = null
              cosRt.bumpRuntimeMetaRev()
            }
            return out
          }
          case 'history':
            return {
              ok: true,
              deskId: desk.id,
              entries: await store.readWikiHistory(desk.id, { limit: args.limit }),
            }
          case 'undo': {
            const out = await store.undoWikiHistory(desk.id, {
              historyId: args.historyId,
              force: false,
            })
            if (out?.ok !== false) {
              cosRt.cachedFullState = null
              cosRt.bumpRuntimeMetaRev()
            }
            return out
          }
          case 'notes': {
            const notes = await store.getWorkerNotes(desk.id, { limit: 20 })
            let triage
            if (desk.decisionModelSelection && notes.some(n => !n.synthesized)) {
              const wikiIdx = await store.readWikiIndex(desk.id, desk.name).catch(() => null)
              const triaged = await triageWorkerNotesForSynthesis(ctx, {
                modelSelection: desk.decisionModelSelection,
                notes,
                wikiIndexPreview: wikiIdx?.content ?? '',
                sessionId: sid,
              }).catch(() => null)
              if (triaged?.ok && triaged.items.length > 0) triage = triaged.items
            }
            return {
              ok: true,
              deskId: desk.id,
              workerNotesDir: store.deskWorkerNotesDir(desk.id),
              notes,
              ...(triage ? { triage } : {}),
            }
          }
          case 'synthesize_notes':
            return {
              ok: true,
              deskId: desk.id,
              ...(await store.archiveWorkerNotes(desk.id, args.fileNames ?? [])),
            }
          default:
            throw new Error(`Unknown cos_wiki action: ${args?.action}`)
        }
      },
    }), 'chief-of-staff: cos_wiki tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_worker_inspect',
      host: 'independent',
      description: 'Read-only inspection of a dispatched worker session in the current Chief of Staff desk (whitelisted by dispatches.json, including cross-repo workers): returns recent DSH event summaries, phase/tool call counts, runtime state, ACP diagnostics, and optionally the redacted final assistant reply (includeFinalReply: true) or a specific event by seq (with optional before/after neighbors), all secret-redacted and length-capped.',
      isConcurrencySafe: () => true,
      parameters: {
        type: 'object',
        properties: {
          sessionId: { type: 'string', description: 'Dispatched worker sessionId.' },
          taskId: { type: 'string', description: 'Task id or identifier (e.g. DP-96) dispatched by this desk.' },
          limit: { type: 'integer', minimum: 1, maximum: MAX_INSPECT_EVENTS, description: `Number of recent events to summarize (default ${DEFAULT_INSPECT_EVENTS}, max ${MAX_INSPECT_EVENTS}).` },
          includeFinalReply: { type: 'boolean', description: 'When true, include the worker redacted final assistant reply text bounded by maxChars.' },
          includeGitFact: { type: 'boolean', description: 'When true, include host-probed git status/HEAD/upstream/ahead facts for the worker local cwd (zero shell).' },
          seq: { type: 'integer', minimum: 0, description: 'Optional specific event sequence number (matching recentEvents[].seq or finalReplySeq) to read in redacted detail.' },
          before: { type: 'integer', minimum: 0, maximum: MAX_INSPECT_NEIGHBORS, description: `Optional count of neighboring event summaries before seq (requires seq, default 0, max ${MAX_INSPECT_NEIGHBORS}).` },
          after: { type: 'integer', minimum: 0, maximum: MAX_INSPECT_NEIGHBORS, description: `Optional count of neighboring event summaries after seq (requires seq, default 0, max ${MAX_INSPECT_NEIGHBORS}).` },
          maxChars: { type: 'integer', minimum: MIN_INSPECT_MAX_CHARS, maximum: MAX_INSPECT_MAX_CHARS, description: `Maximum characters for finalReply text and seq event detail (default ${DEFAULT_INSPECT_MAX_CHARS}, max ${MAX_INSPECT_MAX_CHARS}).` },
        },
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return cosRt.inspectWorker(args ?? {}, sid)
      },
    }), 'chief-of-staff: cos_worker_inspect tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_artifact',
      host: 'independent',
      description: 'Submit a Markdown decision brief for owner review in Foldwork and optionally link it to a task. Returns the artifact ID, URL, revision and review status. Requires dsh-artifacts.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          summary: { type: 'string' },
          options: {
            type: 'array',
            items: {
              oneOf: [
                { type: 'string' },
                {
                  type: 'object',
                  properties: {
                    id: { type: 'string' },
                    title: { type: 'string' },
                    label: { type: 'string' },
                    description: { type: 'string' },
                    summary: { type: 'string' },
                    recommended: { type: 'boolean' },
                  },
                },
              ],
            },
          },
          taskId: { type: 'string' },
        },
        required: ['title'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return cosRt.createLinkedArtifact(args ?? {}, sid, exec)
      },
    }), 'chief-of-staff: cos_artifact tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_desk_send',
      host: 'independent',
      description: 'Send a controlled cross-desk message to a peer Chief of Staff desk (handoff, consult, reply, escalation, or fyi) with server-derived sender identity, hop <= 2 cap, untrusted ~~~text cos-desk-mail fencing, pair wake quota, and silent-by-default delivery.',
      parameters: {
        type: 'object',
        properties: {
          toDeskId: { type: 'string', description: 'Target peer desk id (from peers[] in cos_overview).' },
          kind: { type: 'string', enum: DESK_MAIL_KINDS, description: 'Message intent: handoff, consult, reply, escalation, or fyi.' },
          subject: { type: 'string', maxLength: DESK_MAIL_SUBJECT_MAX, description: 'Concise subject line (<= 120 chars).' },
          body: { type: 'string', maxLength: DESK_MAIL_BODY_MAX, description: 'Structured body (<= 4000 chars); wrapped in ~~~text cos-desk-mail on recipient.' },
          refs: {
            type: 'object',
            properties: {
              artifactIds: { type: 'array', items: { type: 'string', pattern: '^[\\w-]{1,160}$' } },
              taskIds: { type: 'array', items: { type: 'string' } },
              wikiPages: { type: 'array', items: { type: 'string' } },
            },
            additionalProperties: false,
          },
          delivery: { type: 'string', enum: DESK_MAIL_DELIVERIES, description: 'Default inbox. wake_once is permitted only for hop=1 handoff/consult; reply and other kinds force downgrade to silent inbox.' },
          replyToId: { type: 'string', description: 'Optional inbox mail id being replied to (sets hop = parent.hop + 1; > 2 rejected with DESK_MAIL_HOP_LIMIT).' },
          dedupeKey: { type: 'string', description: 'Optional sliding-window deduplication key.' },
        },
        required: ['toDeskId', 'kind', 'subject', 'body'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        try {
          return await cosRt.sendDeskMail(args ?? {}, sid)
        } catch (err) {
          if (err instanceof CosHttpError) {
            return {
              ok: false,
              error: err.code,
              code: err.code,
              message: err.message,
              ...err.extra,
            }
          }
          throw err
        }
      },
    }), 'chief-of-staff: cos_desk_send tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_subscribe',
      host: 'independent',
      description: 'List, propose, pause, or remove event subscriptions (GitHub PR/CI/Issue, inbound webhook, router event, Paseo trigger) for the current Chief of Staff desk. Newly proposed subscriptions wait in Needs You for owner approval before activating.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['list', 'propose', 'pause', 'remove'] },
          subscriptionId: { type: 'string' },
          name: { type: 'string', maxLength: 100 },
          source: { type: 'string', enum: SUBSCRIPTION_SOURCES },
          deliveryAction: { type: 'string', enum: SUBSCRIPTION_ACTIONS },
          filter: {
            type: 'object',
            properties: {
              repo: { type: 'string' },
              branch: { type: 'string' },
              triggerName: { type: 'string' },
              eventTypes: { type: 'array', items: { type: 'string' } },
              labels: { type: 'array', items: { type: 'string' } },
              containsText: { type: 'string' },
              onlyFailing: { type: 'boolean' },
            },
            additionalProperties: false,
          },
          instruction: { type: 'string', maxLength: 1000 },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return cosRt.extensions.manageSubscription(args ?? {}, sid, { ownerInitiated: false })
      },
    }), 'chief-of-staff: cos_subscribe tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_adopt_session',
      host: 'independent',
      description: 'Adopt an existing standalone DSH conversation into the current Chief of Staff desk dispatches and task board without restarting context.',
      parameters: {
        type: 'object',
        properties: {
          sessionId: { type: 'string', description: 'Existing DSH conversation session id to adopt.' },
          taskId: { type: 'string', description: 'Optional existing task id or identifier to link.' },
          title: { type: 'string', description: 'Optional task title when creating a board card.' },
          projectId: { type: 'string' },
          note: { type: 'string', maxLength: 1000 },
        },
        required: ['sessionId'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return cosRt.extensions.adoptSessionIntoDesk(args ?? {}, sid)
      },
    }), 'chief-of-staff: cos_adopt_session tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_pr_watch',
      host: 'independent',
      description: 'Manage local 14-day GitHub PR watches (list, watch, pause, resume, unwatch, poll_now) with 3-round auto-heal circuit breaker, immediate pause on human push, and review-bot comment filtering. Agent watch requests start in report_only; stage_only or push_pr_branch submits a Needs You grant request for owner approval.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['list', 'watch', 'pause', 'resume', 'unwatch', 'poll_now'] },
          watchId: { type: 'string', maxLength: 80 },
          host: { type: 'string', maxLength: 128 },
          repo: { type: 'string', maxLength: 200, description: 'GitHub repository in "owner/repo" format.' },
          number: { type: 'integer', minimum: 1, description: 'Pull request number.' },
          url: { type: 'string', maxLength: 400, description: 'Optional full GitHub PR URL.' },
          taskId: { type: 'string', maxLength: 128 },
          identifier: { type: 'string', maxLength: 48 },
          projectId: { type: 'string', maxLength: 128 },
          autoHealMode: { type: 'string', enum: PR_AUTO_HEAL_MODES },
          healEngine: { type: 'string', maxLength: 64 },
          ignoredBotLogins: { type: 'array', items: { type: 'string', maxLength: 64 }, maxItems: 32 },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        if (!cosRt.prWatchController) throw new CosHttpError('PR Watch is not initialized', 503, 'unavailable')
        return cosRt.prWatchController.managePrWatch(args ?? {}, sid, { ownerInitiated: false })
      },
    }), 'chief-of-staff: cos_pr_watch tool')

    toolCtx.effect(() => toolCtx.tools.register({
      name: 'cos_propose_desk',
      host: 'independent',
      description: 'Propose creating a new specialized Chief of Staff desk (optionally from a template) when recurring work warrants its own coordinator. Submits a grant_request card in Needs You for owner approval.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 80 },
          scope: { type: 'string', enum: DESK_SCOPES },
          templateId: { type: 'string', maxLength: 48 },
          focusPrompt: { type: 'string', maxLength: 4000 },
          projectIds: { type: 'array', items: { type: 'string' } },
          cwd: { type: 'string', maxLength: 240 },
          reason: { type: 'string', maxLength: 600 },
        },
        required: ['name'],
        additionalProperties: false,
      },
      output: {
        schema: { type: 'object' },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      async execute(args, exec) {
        const sid = exec?.agent?.session?.id ?? exec?.agent?.id ?? null
        return cosRt.extensions.proposeDesk(args ?? {}, sid)
      },
    }), 'chief-of-staff: cos_propose_desk tool')
  })
}
