---
name: verify-acp-lifecycle-formal
description: Formally verify the ACP Workbench session runtime lifecycle state machine (connect, prompt, cancel, request, respond, disconnect, failed, idle auto-reap) in packages/acp-workbench/lib/manager.js using TLA+ and /statechart. Use whenever changing session state transitions, async await boundaries, cancellation, shutdown, or idle-reap guards in acp-workbench.
---

# Verify ACP Workbench Runtime Lifecycle (Formal)

Model-check every interleaving of async lifecycle operations in `packages/acp-workbench/lib/manager.js` using TLA+ and read every result with `/statechart`.

## When to run this check

Run this check whenever a change touches any of the covered functions below, or check whether the covered code changed since the last sync commit:

```bash
git diff 84463883f10d20328b46641f83a1504698292bd0 -- packages/acp-workbench/lib/manager.js
```

### Coverage record

- **Sync commit:** `84463883f10d20328b46641f83a1504698292bd0`
- **Covered file:** `packages/acp-workbench/lib/manager.js`
- **Covered functions:**
  - `canAutoReap(session, runtime)` & `scheduleIdleReap(session)` (lines 664–703)
  - `transition(session, state, detail)` (lines 705–716)
  - `noteAdvertised(...)` (lines 960–1004)
  - `isCurrent(session, runtime)` & `connect(session, ...)` (lines 1561–1792)
  - `request(session, runtime, ...)` & `respond(session, op)` (lines 1888–1970)
  - `requireIdle(session)` & `prompt(session, rawText, options)` (lines 2279–2419)
  - `cancel(session)` (lines 2595–2615)
  - `failed(session, runtime, error)` (lines 2617–2645)
  - `disconnect(session, reason)` (lines 2647–2685)
- **Model files:**
  - Spec: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.tla`
  - Config: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.cfg`
  - View: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.view.mjs`

Move the sync commit forward **only after** confirming line-by-line that every action and `await` boundary in `AcpLifecycle.tla` still matches `packages/acp-workbench/lib/manager.js` at the new commit.

## Properties checked

| Invariant | Promise (plain English) | User harm if broken |
| --- | --- | --- |
| `StateRuntimeAlignment` | A session with no live runtime in `this.runtimes` must be `disconnected` or `error`, never `starting`, `idle`, `running`, `waiting`, or `canceling`. | UI shows a dead session as `idle` or active; follow-up prompts fail with "Session must be connected and idle". |
| `NoOrphanedTurn` | A live runtime with `turnId !== null` must have an in-flight `prompt()` flush or an active `session/prompt` RPC. | Session is wedged with a dangling turn that can never complete and blocks new prompts. |
| `CancelTimerNeedsRpc` | The 5-second `cancelTimer` is only armed when a `session/prompt` RPC is in flight or about to be sent. | A canceled pre-send prompt leaves a doomed 5-second timer that forcibly disconnects a healthy CLI process. |
| `WaitingRequiresInteraction` | A live runtime in `waiting` always has at least one pending interaction and an active turn. | UI stays stuck on "Waiting for approval" with no card the user can answer. |
| `NoUnresumableAutoReap` | Idle auto-reap (`idle-timeout` / `idle-evicted`) never disconnects a session lacking `remoteId` or `resume`/`loadSession` capability. | Permanently destroys conversation context for non-resumable CLI providers. |
| `NoBusyAutoReap` | Idle auto-reap never disconnects a session while a turn or pending interaction is active. | Kills an in-flight AI turn or drops an open user approval/question dialog. |

## How to run

Run `/statechart` against:
- spec: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.tla`
- config: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.cfg`
- view: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.view.mjs`
- output: a fresh scratch directory outside the repo (for example `/tmp/acp-lifecycle-out`) so generated charts stay out of git.

Always read the resulting `report.md` and `chart.mmd` produced by `/statechart`.

## Baseline findings at sync commit `84463883f10d20328b46641f83a1504698292bd0`

At the sync commit, `TypeOK`, `WaitingRequiresInteraction`, `NoUnresumableAutoReap`, `NoBusyAutoReap`, and `NoDeadlock` **hold**. Three invariants **break** due to two real race bugs confirmed by replaying the shortest TLC counterexamples directly against `Workbench` in `packages/acp-workbench/lib/manager.js`:

1. **`StateRuntimeAlignment` breaks (5 steps):** `connect()` starts -> `session/new` succeeds and passes the line 1773 `isCurrent` check -> `connect()` suspends at line 1774 `await this.noteAdvertised(...)` (`store.saveProvider`) -> CLI crashes (`failed()`) or user disconnects (`disconnect()`), transitioning to `error`/`disconnected` and deleting the runtime -> `noteAdvertised()` resumes and line 1779 calls `await this.transition(session, 'idle')` without re-checking `isCurrent(session, runtime)`. Result: `session.state === 'idle'` while `this.runtimes.has(session.id) === false`.
2. **`NoOrphanedTurn` & `CancelTimerNeedsRpc` break (6 steps):** `connect()` reaches `idle` -> `prompt()` sets `runtime.turnId` and suspends at line 2302 `await this.transition(session, 'running')` -> `cancel()` runs during the flush, sets `runtime.canceling = true`, transitions to `canceling`, sends `session/cancel`, and arms the 5-second `cancelTimer` -> `prompt()` resumes at line 2304 and throws `'Prompt canceled before sending'` without clearing `turnId`, `canceling`, or `cancelTimer` and without returning to `idle`. Result: `session/prompt` was never sent, yet the session stays wedged in `canceling` until `cancel-timeout` kills the CLI process.

Do not weaken any invariant to make these pass. Keep them failing until `packages/acp-workbench/lib/manager.js` is fixed and the spec is updated to match the fixed code.

## Real bug vs modeling error

Whenever `/statechart` reports a new violation:
1. Read the numbered shortest path in `report.md` and map each action back to its cited line range in `packages/acp-workbench/lib/manager.js`.
2. Replay that exact sequence step-by-step against real `Workbench` using an in-memory `domain` (`onPut` pause hook to pause at the relevant `await`) and fake `subprocess` (same pattern as `packages/acp-workbench/test/manager.test.js`).
3. If real `Workbench` reproduces the broken state, it is a **real bug** — report it with the counterexample in code terms.
4. If real `Workbench` prevents a step the model allowed (for example, a guard or stale-closure check exists in JS that the TLA+ action omitted), fix the TLA+ action in `AcpLifecycle.tla` and re-run `/statechart`.

## Updating the model after intentional code changes

1. Inspect `git diff <sync-commit> -- packages/acp-workbench/lib/manager.js`.
2. Update the matching actions, guards, or `await` split points in `AcpLifecycle.tla` (and labels in `AcpLifecycle.view.mjs` if new states/actions were added).
3. Re-run `/statechart` into a fresh scratch folder outside the repo.
4. Confirm expected invariants hold (and verify any previously broken invariant now passes only if the real code fix is present).
5. Update the sync commit hash in `AcpLifecycle.tla` and in this `SKILL.md`.

## Scope, bounds, and assumptions

- **Verified:** Single ACP session across repeated connect/disconnect/crash cycles, both `resumable = TRUE` and `resumable = FALSE` providers, and all interleavings of the modeled `await` boundaries (`connect` spawn vs `noteAdvertised`, `prompt` flush vs RPC send, `cancel` during startup vs active turn, interaction open/respond, `disconnect`, `failed`, and `canAutoReap`).
- **Left out:** Multi-session `maxIdleRuntimes` LRU eviction ordering across distinct sessions; `configure()` (`manager.js:2439-2593`); Antigravity `deferredEnd` background-tool wakeup timers (`manager.js:1980-2003, 2363-2390`); storage write failures inside `store.flush()` / `saveSession()`.
