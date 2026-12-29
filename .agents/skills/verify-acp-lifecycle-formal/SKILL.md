---
name: verify-acp-lifecycle-formal
description: Formally verify the ACP Workbench session runtime lifecycle (connect, configure, prompt, cancel, request, respond, disconnect, failed, idle auto-reap) in packages/acp-workbench/lib/manager.js using TLA+ and /statechart. Use whenever changing session state transitions, async await boundaries, configure(), cancellation, shutdown, or idle-reap guards in acp-workbench.
---

# Verify ACP Workbench Runtime Lifecycle (Formal)

Model-check every interleaving of async lifecycle operations in `packages/acp-workbench/lib/manager.js` using TLA+ and read every result with `/statechart`.

## When to run this check

Run this check whenever a change touches any covered function below, or check whether `manager.js` changed since the last sync commit:

```bash
git diff eb046fa -- packages/acp-workbench/lib/manager.js
```

### Coverage record

- **Sync commit:** `eb046fa`
- **Covered file:** `packages/acp-workbench/lib/manager.js`
- **Covered functions:**
  - `acquireIdleLease(session)`, `canAutoReap(session, runtime)` & `scheduleIdleReap(session)`
  - `transition(session, state, detail)`
  - `noteAdvertised(...)`
  - `isCurrent(session, runtime)` & `connect(session, ...)`
  - `request(session, runtime, ...)` & `respond(session, op)`
  - `settleTurnBackgroundTasks(...)`, `detachDeferred(session)` & `stopBackgroundTask(session, itemId, ...)`
  - `requireIdle(session)` & `prompt(session, rawText, options)` (including `asyncToolWakeup` `deferredEnd`)
  - `configure(session, op)` (including `clearIdleTimer` and `needsYoloSync` `session/resume`)
  - `cancel(session)` (including immediate `deferredEnd` completion)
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

Move the sync commit forward only after confirming line-by-line that every action and `await` boundary in both `.tla` files matches `packages/acp-workbench/lib/manager.js` at the new commit, then confirm `node scripts/check-formal-drift.mjs --strict` exits `0`.

## Properties checked

| Model | Invariant | Promise (plain English) | User harm if broken |
| --- | --- | --- | --- |
| Both | `StateRuntimeAlignment` | A session with no live runtime in `this.runtimes` must be `disconnected` or `error`, never `starting`, `idle`, `running`, `waiting`, or `canceling`. | UI shows a dead session as `idle`; follow-up prompts fail with "Session must be connected and idle". |
| `AcpConfigure` | `NoIdleTimerDuringConfigure` | Entering `configure()` clears `idleTimer` so idle auto-reap cannot fire mid-reconfiguration. | Idle reaper disconnects a session while switching models or YOLO mode. |
| `AcpLifecycle` | `NoOrphanedTurn` | A live runtime with `turnId !== null` must have an in-flight `prompt()` flush, an active `session/prompt` RPC, or an active `deferredEnd` awaiting background tasks. | Session is wedged with a dangling turn that blocks new prompts. |
| `AcpLifecycle` | `CancelTimerNeedsRpc` | The 5-second `cancelTimer` is only armed when a `session/prompt` RPC is flushing or in flight (never during `deferredEnd` cancel or idle). | A canceled pre-send or deferred turn leaves a 5-second timer that forcibly disconnects a healthy CLI process. |
| `AcpLifecycle` | `WaitingRequiresInteraction` | A live runtime in `waiting` always has at least one pending interaction and an active turn. | UI stays stuck on "Waiting for approval" with no card the user can answer. |
| `AcpLifecycle` | `NoUnresumableAutoReap` | Idle auto-reap never disconnects a session lacking `remoteId` or `resume`/`loadSession` capability. | Destroys conversation context for non-resumable CLI providers. |
| `AcpLifecycle` | `NoBusyAutoReap` | Idle auto-reap never disconnects a session while a turn or pending interaction is active. | Kills an in-flight AI turn or drops an open user approval/question dialog. |
| `AcpLifecycle` | `NoLeasedAutoReap` | Idle auto-reap never disconnects a session while an `idleLeases` startup/delegation lease is held (`acquireIdleLease`). | Reaps a freshly connected delegated ACP runtime before the caller submits its first prompt. |
| `AcpLifecycle` | `NoBgTaskAutoReap` | Idle auto-reap never disconnects a session while a detached or active background task is `running` or `stopping`. | Kills detached background commands/subagents once the turn returns to `idle`. |
| `AcpLifecycle` | `DeferredRequiresTurn` | A live runtime with `deferredEnd` always has `turnActive` and `!rpcInFlight`. | Background-task detach/cancel logic fires without an active deferred turn. |
| `AcpLifecycle` | `StopRpcNeverResurrectsSettled` | A failing or declined `_session/async_task/stop` RPC never flips an already-settled background task back to `running`. | Finished background task stays stuck as `running` forever and blocks idle reap. |

## How to run

### Direct TLC CLI via `mise` Java 25 (recommended in non-login subshells)

Non-login subshells on macOS do not load `mise` shims on `PATH`, so bare `java` hits the macOS Java stub error. Resolve the `mise`-managed Java 25 runtime and `tla2tools` jar directly via `mise where` (falling back to `~/.local/share/mise/installs/...`):

```bash
JAVA="$(mise where java 2>/dev/null || echo ~/.local/share/mise/installs/java/temurin-25.0.5.1+2.0.LTS)/bin/java"
TLA_JAR="$(mise where http:tla2tools 2>/dev/null || echo ~/.local/share/mise/installs/http-tla2tools/1.7.4)/tla2tools.jar"

for model in AcpLifecycle AcpConfigure; do
  "$JAVA" -XX:+UseParallelGC -cp "$TLA_JAR" tlc2.TLC \
    -workers auto -cleanup -metadir "/tmp/tlc-${model}" \
    -config ".agents/skills/verify-acp-lifecycle-formal/spec/${model}.cfg" \
    ".agents/skills/verify-acp-lifecycle-formal/spec/${model}.tla"
done
```

### Visual statechart summary

You can also run `/statechart` against both pairs (`AcpLifecycle` and `AcpConfigure`), writing `--out` to a fresh scratch directory outside the repo (for example `/tmp/acp-lifecycle-out` and `/tmp/acp-configure-out`), and read `report.md` and `chart.mmd`.

## Baseline status at sync commit `eb046fa`

All invariants in both `AcpLifecycle` (6,863 states generated, 1,396 distinct states, depth 25) and `AcpConfigure` (43 states generated, 23 distinct states, depth 5) **hold** with zero violations on `TLC Version 2.19` (`temurin-25.0.5.1+2.0.LTS`):
- `connect()` re-checks `isCurrent(session, runtime)` after `await noteAdvertised(...)` before `transition(session, 'idle')`.
- `configure()` clears `idleTimer` on entry and re-checks `isCurrent(session, runtime)` after primary RPC, `await noteAdvertised(...)`, and `needsYoloSync` `session/resume` before `transition(session, 'idle')`.
- `prompt()` clears `cancelTimer`, `turnId`, `canceling`, and turn metadata and transitions back to `idle` before throwing when canceled during the pre-send flush.
- `acquireIdleLease()` (`idleLeases`) and `hasRunningBackgroundTasks(runtime)` block `canAutoReap()` during startup leases and detached/active background tasks.
- `detachDeferred()`, `cancel()` during `deferredEnd`, and `stopBackgroundTask()` (`rpc` / `agent` / `reconnect` modes) preserve `StateRuntimeAlignment`, `CancelTimerNeedsRpc`, and `StopRpcNeverResurrectsSettled`.

## Real bug vs modeling error

Whenever `/statechart` reports a violation:
1. Read the numbered shortest path in `report.md` and map each action to its line range in `packages/acp-workbench/lib/manager.js`.
2. Replay that sequence step-by-step against real `Workbench` using an in-memory `domain` (`onPut` pause hook) and fake `subprocess` (same pattern as `packages/acp-workbench/test/manager.test.js`).
3. If real `Workbench` reproduces the broken state, report or fix the real bug without weakening any invariant.
4. If real `Workbench` prevents a step the model allowed, update the `.tla` action to match the code guard and re-run `/statechart`.

## Updating the model after intentional code changes

1. Inspect `git diff eb046fa -- packages/acp-workbench/lib/manager.js`, or run `node scripts/check-formal-drift.mjs --strict`.
2. Update matching actions, guards, or `await` split points in `AcpLifecycle.tla` / `AcpConfigure.tla` (and labels in `.view.mjs`).
3. Re-run `/statechart` into fresh scratch folders outside the repo.
4. Confirm a deliberate scratch break (removing an `isCurrent` check or pre-send cleanup) causes the matching invariant to fail, then drop the break and confirm all invariants hold.
5. Update the sync commit hash in the `.tla` headers and in this `SKILL.md`.

## Scope, bounds, and assumptions

- **Verified:** Single ACP session across repeated connect/configure/disconnect/crash cycles, both `resumable = TRUE` and `resumable = FALSE` providers, startup/delegation `idleLeases`, Antigravity `deferredEnd` background-task deferral/detach/cancel, `stopBackgroundTask` (`rpc` / `agent` / `reconnect` + natural settlement race), and `configure()` (`clearIdleTimer`, `noteAdvertised`, `needsYoloSync` `session/resume`).
- **Left out:** Multi-session `maxIdleRuntimes` LRU eviction ordering across distinct sessions; storage write failures inside `store.flush()` / `saveSession()`; detached wakeup message buffering text compaction.
