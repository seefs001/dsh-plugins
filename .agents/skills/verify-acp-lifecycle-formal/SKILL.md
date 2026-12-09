---
name: verify-acp-lifecycle-formal
description: Formally verify the ACP Workbench session runtime lifecycle (connect, configure, prompt, cancel, request, respond, disconnect, failed, idle auto-reap) in packages/acp-workbench/lib/manager.js using TLA+ and /statechart. Use whenever changing session state transitions, async await boundaries, configure(), cancellation, shutdown, or idle-reap guards in acp-workbench.
---

# Verify ACP Workbench Runtime Lifecycle (Formal)

Model-check every interleaving of async lifecycle operations in `packages/acp-workbench/lib/manager.js` using TLA+ and read every result with `/statechart`.

## When to run this check

Run this check whenever a change touches any covered function below, or check whether `manager.js` changed since the last sync commit:

```bash
git diff 0df6a71 -- packages/acp-workbench/lib/manager.js
```

### Coverage record

- **Sync commit:** `0df6a71`
- **Covered file:** `packages/acp-workbench/lib/manager.js`
- **Covered functions:**
  - `canAutoReap(session, runtime)` & `scheduleIdleReap(session)`
  - `transition(session, state, detail)`
  - `noteAdvertised(...)`
  - `isCurrent(session, runtime)` & `connect(session, ...)`
  - `request(session, runtime, ...)` & `respond(session, op)`
  - `requireIdle(session)` & `prompt(session, rawText, options)`
  - `configure(session, op)`
  - `cancel(session)`
  - `failed(session, runtime, error)`
  - `disconnect(session, reason)`
- **Model files:**
  - Session lifecycle:
    - Spec: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.tla`
    - Config: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.cfg`
    - View: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpLifecycle.view.mjs`
  - Configuration vs shutdown:
    - Spec: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpConfigure.tla`
    - Config: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpConfigure.cfg`
    - View: `.agents/skills/verify-acp-lifecycle-formal/spec/AcpConfigure.view.mjs`

Move the sync commit forward only after confirming line-by-line that every action and `await` boundary in both `.tla` files matches `packages/acp-workbench/lib/manager.js` at the new commit.

## Properties checked

| Model | Invariant | Promise (plain English) | User harm if broken |
| --- | --- | --- | --- |
| Both | `StateRuntimeAlignment` | A session with no live runtime in `this.runtimes` must be `disconnected` or `error`, never `starting`, `idle`, `running`, `waiting`, or `canceling`. | UI shows a dead session as `idle`; follow-up prompts fail with "Session must be connected and idle". |
| `AcpLifecycle` | `NoOrphanedTurn` | A live runtime with `turnId !== null` must have an in-flight `prompt()` flush or an active `session/prompt` RPC. | Session is wedged with a dangling turn that blocks new prompts. |
| `AcpLifecycle` | `CancelTimerNeedsRpc` | The 5-second `cancelTimer` is only armed when a `session/prompt` RPC is flushing or in flight. | A canceled pre-send prompt leaves a 5-second timer that forcibly disconnects a healthy CLI process. |
| `AcpLifecycle` | `WaitingRequiresInteraction` | A live runtime in `waiting` always has at least one pending interaction and an active turn. | UI stays stuck on "Waiting for approval" with no card the user can answer. |
| `AcpLifecycle` | `NoUnresumableAutoReap` | Idle auto-reap never disconnects a session lacking `remoteId` or `resume`/`loadSession` capability. | Destroys conversation context for non-resumable CLI providers. |
| `AcpLifecycle` | `NoBusyAutoReap` | Idle auto-reap never disconnects a session while a turn or pending interaction is active. | Kills an in-flight AI turn or drops an open user approval/question dialog. |

## How to run

Run `/statechart` against both pairs (`AcpLifecycle` and `AcpConfigure`), writing `--out` to a fresh scratch directory outside the repo (for example `/tmp/acp-lifecycle-out` and `/tmp/acp-configure-out`).

Read the resulting `report.md` and `chart.mmd` produced by `/statechart`.

## Baseline status at sync commit `0df6a71`

All invariants in both `AcpLifecycle` (124 states, 258 steps) and `AcpConfigure` (17 states, 27 steps) **hold**:
- `connect()` re-checks `isCurrent(session, runtime)` after `await this.noteAdvertised(...)` before `transition(session, 'idle')`.
- `configure()` re-checks `isCurrent(session, runtime)` after `await this.noteAdvertised(...)` before `transition(session, 'idle')`.
- `prompt()` clears `cancelTimer`, `turnId`, `canceling`, and turn metadata and transitions back to `idle` before throwing when canceled during the pre-send flush.

## Real bug vs modeling error

Whenever `/statechart` reports a violation:
1. Read the numbered shortest path in `report.md` and map each action to its line range in `packages/acp-workbench/lib/manager.js`.
2. Replay that sequence step-by-step against real `Workbench` using an in-memory `domain` (`onPut` pause hook) and fake `subprocess` (same pattern as `packages/acp-workbench/test/manager.test.js`).
3. If real `Workbench` reproduces the broken state, report or fix the real bug without weakening any invariant.
4. If real `Workbench` prevents a step the model allowed, update the `.tla` action to match the code guard and re-run `/statechart`.

## Updating the model after intentional code changes

1. Inspect `git diff 0df6a71 -- packages/acp-workbench/lib/manager.js`.
2. Update matching actions, guards, or `await` split points in `AcpLifecycle.tla` / `AcpConfigure.tla` (and labels in `.view.mjs`).
3. Re-run `/statechart` into fresh scratch folders outside the repo.
4. Confirm a deliberate scratch break (removing an `isCurrent` check or pre-send cleanup) causes the matching invariant to fail, then drop the break and confirm all invariants hold.
5. Update the sync commit hash in the `.tla` headers and in this `SKILL.md`.

## Scope, bounds, and assumptions

- **Verified:** Single ACP session across repeated connect/configure/disconnect/crash cycles, both `resumable = TRUE` and `resumable = FALSE` providers, and all interleavings of modeled `await` boundaries (`connect` spawn vs `noteAdvertised`, `configure` RPC vs `noteAdvertised`, `prompt` flush vs RPC send, `cancel`, interaction open/respond, `disconnect`, `failed`, and `canAutoReap`).
- **Left out:** Multi-session `maxIdleRuntimes` LRU eviction ordering across distinct sessions; Grok `needsYoloSync` `session/resume` branch inside `configure()`; Antigravity `deferredEnd` background-tool wakeup timers; storage write failures inside `store.flush()` / `saveSession()`.
