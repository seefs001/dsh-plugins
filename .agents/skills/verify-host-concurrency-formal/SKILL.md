---
name: verify-host-concurrency-formal
description: Formally verify async concurrency lifecycles across shared dsh-fs.js, DSH-FS bidirectional fs-store.js (task-board, memorial, roles, prompt-shortcut), paseo-hub daemon/bridge/RunStore, herdr core-client/ws-bridge, github-panel TtlCache, and task-board/memorial runtime.js using TLA+ and /statechart. Use whenever editing those files, await boundaries, owner locks, rev conflicts, reconnect logic, cache epochs, or attention/turn-end state machines.
---

# Verify Host Concurrency Lifecycles (Formal)

Model-check async interleavings across six core stateful subsystems in `dsh-plugins` with TLA+ and read every result with `/statechart`.

## When to run this check

Run the matching model whenever a change touches any covered file below, or check drift since the last sync commit (`eb046fa`):

```bash
git diff eb046fa -- \
  packages/acp-workbench/lib/dsh-fs.js \
  packages/annotations/lib/dsh-fs.js \
  packages/cheat-sheet/lib/dsh-fs.js \
  packages/config-backup/lib/dsh-fs.js \
  packages/event-router/lib/dsh-fs.js \
  packages/github-panel/lib/dsh-fs.js \
  packages/herdr/lib/dsh-fs.js \
  packages/model-favorites/lib/dsh-fs.js \
  packages/paseo-hub/lib/dsh-fs.js \
  packages/pi-tools/lib/dsh-fs.js \
  packages/prompt-shortcut/lib/dsh-fs.js \
  packages/roles/lib/dsh-fs.js \
  packages/session-groups/lib/dsh-fs.js \
  packages/task-board/lib/dsh-fs.js \
  packages/task-board/lib/fs-store.js \
  packages/roles/lib/fs-store.js \
  packages/prompt-shortcut/lib/store.js \
  packages/paseo-hub/lib/connector.js \
  packages/paseo-hub/lib/bridge.js \
  packages/paseo-hub/lib/store.js \
  packages/paseo-hub/lib/http.js \
  packages/herdr/lib/core-client.js \
  packages/herdr/lib/ws-bridge.js \
  packages/herdr/lib/index.js \
  packages/github-panel/lib/index.js \
  packages/task-board/lib/runtime.js \
  packages/task-board/lib/session-lifecycle.js
```

## Coverage matrix (sync commit `eb046fa`)

All model files live under `.agents/skills/verify-host-concurrency-formal/spec/<Model>.{tla,cfg,view.mjs}`.

| Model | Covered files & functions | Invariants that hold at `eb046fa` | User harm if broken |
| --- | --- | --- | --- |
| `DshFsSandboxGrants` | 14 `packages/*/lib/dsh-fs.js` packages: 9 byte-identical full host-runtime adapters (`cheat-sheet`, `event-router`, `model-favorites`, `paseo-hub`, `pi-tools`, `prompt-shortcut`, `roles`, `session-groups`, `task-board`) with `attachDshFsHostRuntime` role-based failover (`registrations`, `electRole`, `releaseRole`), `reconcileSession`, `releaseSession`, `registerMount`, and `dsh-fs.bus.v1` subpath extensions, shared with 3 mount-client/projection adapters (`acp-workbench`, `github-panel`, `herdr`) and 2 specialized helpers (`annotations`, `config-backup`) | `NoGrantWhenInactive`, `NoLeakedOwnerAfterDispose`, `SingleOwnerAtMost`, `EligibleStandbyTakesOver`, `SettledNoStaleGrant`, `SettledAllActiveMountsGranted` | Early plugin unload or missing `sandboxPolicy` permanently locks out host runtime instead of failing over to standby; stale `reconcileSession` revokes active mount write access or grants removed directories. |
| `DshFsBidirectionalSync` | `packages/task-board/lib/fs-store.js` (`validateWrite`, `commitWrite`, `processExternalChange`, `scheduleWatchedFile`, `dsh-fs.bus.v1` subpath delegation), shared pattern in `roles/lib/fs-store.js`, `prompt-shortcut/lib/store.js`, `dsh-fs.js` (`createEchoSuppressor`) | `ConflictPreservesSidecar`, `NoSilentLostHostUpdate`, `NoRevRegression`, `QuiescentDiskMatchesHost`, `NoPhantomRevBump`, `NoErrorSidecarLoop` | Stale external commit silently overwrites newer host edits or rolls `rev` backward; expired echo bumps `rev` on unchanged files; error/conflict sidecar writes trigger recursive `.error.error.json` loops; conflict restore rewrites disk to an older rev. |
| `PaseoHubLifecycle` | `packages/paseo-hub/lib/{connector,bridge,store,http}.js`: `disconnect`, `reconnectNow`, `openDaemonSocket` (with `try/catch` connect failure guard), `create`, `acknowledgeCreate`, `RunStore.put`/`remove` (with atomic `{ expectedSessionId, restore }` rollback) | `OpenSocketMatchesGen`, `BridgeRequiresOpenSocket`, `SingleConnIdempotencyAndStoreSafe`, `NoLiveBridgeWhenDisconnected`, `ConnectedRequiresRelationship`, `UniqueSessionPerIdempotencyKey`, `StoreIndexMatchesTable`, `AcknowledgedRunTrackedInStore` | Unenrolled daemon keeps zombie socket/bridge; connect error leaks bridge or fights disconnect; reconnect retry spawns duplicate sessions, desyncs `RunStore` `table`/`index` during rollback restore, or wipes an acknowledged run. |
| `HerdrLifecycle` | `packages/herdr/lib/{core-client,ws-bridge,index,wire}.js`: `start`, `startServer`, `reconnectNow`, `dispose`, `#onHandshakeData`, `#bootstrapAfterHello`, `#subscribeChannel`, `#scheduleRefresh` / `#bootstrapRefreshes`, `#teardownSocket`, `attachStream`, `HerdrWsBridge` | `ReadyImpliesLiveSocket`, `BootstrappingImpliesFramedSocket`, `EventChannelMatchesConnection`, `DisposedNoLeakedResources`, `BridgeStreamConsistent`, `ReadyNoStrandedBootstrapRefresh`, `RefreshTimerRequiresReady` | Stale bootstrap reports zombie `ready` without socket; refreshes buffered during bootstrap strand or fire after teardown; leaked `#eventChannels` hijacks new terminal PTY output after reconnect; `dispose()` leaves `hc server start` or refresh timers running. |
| `GithubTtlCache` | `packages/github-panel/lib/index.js`: `TtlCache` (`load`, `startFetch`, `set`, `delete`, `deletePrefix`, `clear`, `raceWithSignal`) — unchanged since `0df6a71` | `InflightPointerMatchesActive`, `NoStaleOverwrite`, `StrictCallerNeverGetsStaleOnError`, `ClearedCacheStaysEmpty`, `DeletedPrefixNotResurrected` | Stale fetch overwrites force-refresh; SWR error fallback leaks expired data to strict tool callers; in-flight fetch resurrects cleared or deleted cache entries. |
| `TaskBoardRuntime` | `packages/task-board/lib/runtime.js` and shared bus `packages/task-board/lib/session-lifecycle.js` (`dsh-plugins.session-lifecycle.v1`): `createRuntimeTracker` (`addAttention`, `clearAttention`, `deferForSubagents`, `approval/request`, `user-questions/request`, `agent/error`, `agent/disposed`, `session/event`) | `DisposedAgentClearsAttention`, `ErroredTurnPreservesError`, `CompletedTurnReportsReady`, `SubagentWaitOnlyWhenIdle`, `NoPrematureReady`, `PendingReadyRequiresActiveAttention` | Disposed agent stays stuck awaiting approval; microtask-delayed approval settlement swallows `turn/end` or clobbers `agent/error` back to `idle`, breaking board auto-transitions. |

Move the sync commit forward only after confirming line-by-line that every action and `await` split in the touched `.tla` file matches the code at the new commit, then confirm `node scripts/check-formal-drift.mjs --strict` exits `0`.

## How to run

### Direct TLC CLI via `mise` Java 25 (recommended in non-login subshells)

Non-login subshells on macOS do not load `mise` shims on `PATH`, so bare `java` hits the macOS Java stub error. Resolve the `mise`-managed Java 25 runtime and `tla2tools` jar directly via `mise where` (falling back to `~/.local/share/mise/installs/...`):

```bash
JAVA="$(mise where java 2>/dev/null || echo ~/.local/share/mise/installs/java/temurin-25.0.5.1+2.0.LTS)/bin/java"
TLA_JAR="$(mise where http:tla2tools 2>/dev/null || echo ~/.local/share/mise/installs/http-tla2tools/1.7.4)/tla2tools.jar"

for model in DshFsSandboxGrants DshFsBidirectionalSync PaseoHubLifecycle HerdrLifecycle GithubTtlCache TaskBoardRuntime; do
  "$JAVA" -XX:+UseParallelGC -cp "$TLA_JAR" tlc2.TLC \
    -workers auto -cleanup -metadir "/tmp/tlc-${model}" \
    -config ".agents/skills/verify-host-concurrency-formal/spec/${model}.cfg" \
    ".agents/skills/verify-host-concurrency-formal/spec/${model}.tla"
done
```

### Visual statechart summary

You can also run `/statechart` against any touched model under `.agents/skills/verify-host-concurrency-formal/spec/`, writing `--out` to a fresh scratch directory outside the repo (for example `/tmp/verify-<model>`), and read `report.md` and `chart.mmd`.

### Baseline status at sync commit `eb046fa`

All six models hold with zero violations on `TLC Version 2.19` (`temurin-25.0.5.1+2.0.LTS`):
- `DshFsSandboxGrants`: 1,039 states generated, 354 distinct states (depth 11)
- `DshFsBidirectionalSync`: 268 states generated, 87 distinct states (depth 9)
- `PaseoHubLifecycle`: 150 states generated, 70 distinct states (depth 7)
- `HerdrLifecycle`: 921 states generated, 278 distinct states (depth 15)
- `GithubTtlCache`: 673 states generated, 223 distinct states (depth 9)
- `TaskBoardRuntime`: 81 states generated, 35 distinct states (depth 5)

## Real bug vs modeling error

Whenever `/statechart` reports a violation:
1. Read the numbered shortest path in `report.md` and map each action back to its cited lines in the target package.
2. Replay that exact interleaving step-by-step against the real unmodified module in a temporary Node script outside the repo (using pause hooks or fake sockets/stores at the exact `await` points).
3. If the real module reproduces the broken state, treat it as a real bug and fix the product code without weakening any invariant.
4. If the real module prevents a step the model allowed, update the `.tla` action to match the real guard and re-run `/statechart`.

## Updating models after intentional code changes

1. Diff the covered files against the sync commit (`git diff eb046fa -- <files>`), or run `node scripts/check-formal-drift.mjs --strict`.
2. Update the matching `.tla` actions, guards, or `await` boundaries (and `.view.mjs` labels if states/actions changed) from the code before rerunning.
3. Re-run `/statechart` into a fresh scratch directory outside the repo.
4. Confirm the updated check can still fail by temporarily breaking a guarded check in a scratch test or mutant, then confirm the real code passes cleanly.
5. Update the sync commit hash in the `.tla` header and in this `SKILL.md` (or run `/maintain-formal-verification-skill`).

## Scope, bounds, and omissions

- **`DshFsSandboxGrants`:** 2 registered host-runtime adapters (`p1`, `p2`), 1 session, 1 `global-rw` mount, serialized per-session `reconcileSession` with failover and stale-runner exit; omits Cordis service hot-restart re-entry and `archive`/`skills`/`guard`/`sse`/`service` interiors beyond their identical role-based failover lock.
- **`DshFsBidirectionalSync`:** 1 existing record (`hostEdits <= 2`, `extEdits <= 1`, `echoExpires <= 1`), sidecar watcher exclusion, and `dsh-fs.bus.v1` subpath delegation isolation; omits `new-<slug>.md` draft numbering, cross-project renames, and backup restore.
- **`PaseoHubLifecycle`:** 1 Hub relationship, 1 idempotency key (with and without prior dead record `s0` rollback restore), up to 1 reconnect plus connect `try/catch` failure; omits `sendMessage` in-flight dedup, `archive`/`restore` lock interleavings, device login polling, and `evictOverflow`.
- **`HerdrLifecycle`:** `MaxConn = 6`, 1 WS client, 1 stream, `#bootstrapRefreshes` buffer and `#refreshTimers` under Node.js microtask-first ordering; omits re-entrant `dispose()`/`reconnectNow()` inside synchronous `'state'` listeners.
- **`GithubTtlCache`:** 1 key, concurrent SWR/normal/force fetches, 1 strict coalesced caller, `clear()` and `deletePrefix()`; omits multi-key LRU eviction and `materializer.js` disk I/O.
- **`TaskBoardRuntime`:** 1 session, 1 turn, 1 approval request, 1 `agent/error`, 1 `turn/end`; omits cold `hydrateSessions` and `beforeTurnReady` async hook delays.
