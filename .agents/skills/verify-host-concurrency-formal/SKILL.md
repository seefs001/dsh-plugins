---
name: verify-host-concurrency-formal
description: Formally verify async concurrency lifecycles across shared dsh-fs.js, DSH-FS bidirectional fs-store.js (task-board, memorial, roles, prompt-shortcut), paseo-hub daemon/bridge/RunStore, herdr core-client/ws-bridge, github-panel TtlCache, and task-board/memorial runtime.js using TLA+ and /statechart. Use whenever editing those files, await boundaries, owner locks, rev conflicts, reconnect logic, cache epochs, or attention/turn-end state machines.
---

# Verify Host Concurrency Lifecycles (Formal)

Model-check async interleavings across six core stateful subsystems in `dsh-plugins` with TLA+ and read every result with `/statechart`.

## When to run this check

Run the matching model whenever a change touches any covered file below, or check drift since the last sync commit (`0df6a71`):

```bash
git diff 0df6a71 -- \
  packages/task-board/lib/dsh-fs.js \
  packages/task-board/lib/fs-store.js \
  packages/memorial/lib/fs-store.js \
  packages/roles/lib/fs-store.js \
  packages/prompt-shortcut/lib/store.js \
  packages/paseo-hub/lib/connector.js \
  packages/paseo-hub/lib/bridge.js \
  packages/paseo-hub/lib/store.js \
  packages/paseo-hub/lib/http.js \
  packages/herdr/lib/core-client.js \
  packages/herdr/lib/ws-bridge.js \
  packages/github-panel/lib/index.js \
  packages/task-board/lib/runtime.js \
  packages/memorial/lib/runtime.js
```

## Coverage matrix (sync commit `0df6a71`)

All model files live under `.agents/skills/verify-host-concurrency-formal/spec/<Model>.{tla,cfg,view.mjs}`.

| Model | Covered files & functions | Invariants that hold at `0df6a71` | User harm if broken |
| --- | --- | --- | --- |
| `DshFsSandboxGrants` | Byte-identical `dsh-fs.js` in 10 packages (`canvas`, `cheat-sheet`, `memorial`, `model-favorites`, `paseo-hub`, `pi-tools`, `prompt-shortcut`, `roles`, `session-groups`, `task-board`): `attachDshFsHostRuntime`, `reconcileSession`, `releaseSession`, `registerMount` | `NoGrantWhenInactive`, `NoLeakedOwnerAfterDispose`, `SettledNoStaleGrant`, `SettledAllActiveMountsGranted` | Early plugin unload permanently locks out host runtime; stale `reconcileSession` revokes active mount write access or grants removed directories. |
| `DshFsBidirectionalSync` | `packages/task-board/lib/fs-store.js` (`validateWrite`, `commitWrite`, `processExternalChange`), shared pattern in `memorial/lib/fs-store.js`, `memorial/lib/index.js`, `roles/lib/fs-store.js`, `prompt-shortcut/lib/store.js`, `dsh-fs.js` (`createEchoSuppressor`) | `ConflictPreservesSidecar`, `NoSilentLostHostUpdate`, `NoRevRegression`, `QuiescentDiskMatchesHost`, `NoPhantomRevBump` | Stale external commit silently overwrites newer host edits or rolls `rev` backward; expired echo bumps `rev` on unchanged files; conflict restore rewrites disk to an older rev. |
| `PaseoHubLifecycle` | `packages/paseo-hub/lib/{connector,bridge,store,http}.js`: `disconnect`, `reconnectNow`, `openDaemonSocket`, `create`, `acknowledgeCreate`, `RunStore.put`/`remove` | `OpenSocketMatchesGen`, `BridgeRequiresOpenSocket`, `SingleConnIdempotencyAndStoreSafe`, `NoLiveBridgeWhenDisconnected`, `ConnectedRequiresRelationship`, `UniqueSessionPerIdempotencyKey`, `StoreIndexMatchesTable`, `AcknowledgedRunTrackedInStore` | Unenrolled daemon keeps zombie socket/bridge; reconnect retry spawns duplicate sessions, desyncs `RunStore` `table`/`index`, or wipes an acknowledged run. |
| `HerdrLifecycle` | `packages/herdr/lib/{core-client,ws-bridge,index,wire}.js`: `start`, `startServer`, `reconnectNow`, `dispose`, `#onHandshakeData`, `#bootstrapAfterHello`, `#subscribeChannel`, `#teardownSocket`, `attachStream`, `HerdrWsBridge` | `ReadyImpliesLiveSocket`, `BootstrappingImpliesFramedSocket`, `EventChannelMatchesConnection`, `DisposedNoLeakedResources`, `BridgeStreamConsistent` | Stale bootstrap reports zombie `ready` without socket; leaked `#eventChannels` hijacks new terminal PTY output after reconnect; `dispose()` leaves `hc server start` running. |
| `GithubTtlCache` | `packages/github-panel/lib/index.js`: `TtlCache` (`load`, `startFetch`, `set`, `delete`, `deletePrefix`, `clear`, `raceWithSignal`) | `InflightPointerMatchesActive`, `NoStaleOverwrite`, `StrictCallerNeverGetsStaleOnError`, `ClearedCacheStaysEmpty`, `DeletedPrefixNotResurrected` | Stale fetch overwrites force-refresh; SWR error fallback leaks expired data to strict tool callers; in-flight fetch resurrects cleared or deleted cache entries. |
| `TaskBoardRuntime` | `packages/task-board/lib/runtime.js` and isomorphic `packages/memorial/lib/runtime.js`: `createRuntimeTracker` (`addAttention`, `clearAttention`, `deferForSubagents`, `approval/request`, `user-questions/request`, `agent/error`, `agent/disposed`, `session/event`) | `DisposedAgentClearsAttention`, `ErroredTurnPreservesError`, `CompletedTurnReportsReady`, `SubagentWaitOnlyWhenIdle`, `NoPrematureReady`, `PendingReadyRequiresActiveAttention` | Disposed agent stays stuck awaiting approval; microtask-delayed approval settlement swallows `turn/end` or clobbers `agent/error` back to `idle`, breaking board auto-transitions. |

Move the sync commit forward only after confirming line-by-line that every action and `await` split in the touched `.tla` file matches the code at the new commit.

## How to run

Run `/statechart` against the touched model(s) under `.agents/skills/verify-host-concurrency-formal/spec/`, writing `--out` to a fresh scratch directory outside the repo (for example `/tmp/verify-<model>`).

Read the resulting `report.md` and `chart.mmd` produced by `/statechart`. All six models hold with zero violations at `0df6a71`.

## Real bug vs modeling error

Whenever `/statechart` reports a violation:
1. Read the numbered shortest path in `report.md` and map each action back to its cited lines in the target package.
2. Replay that exact interleaving step-by-step against the real unmodified module in a temporary Node script outside the repo (using pause hooks or fake sockets/stores at the exact `await` points).
3. If the real module reproduces the broken state, treat it as a real bug and fix the product code without weakening any invariant.
4. If the real module prevents a step the model allowed, update the `.tla` action to match the real guard and re-run `/statechart`.

## Updating models after intentional code changes

1. Diff the covered files against the sync commit (`git diff 0df6a71 -- <files>`).
2. Update the matching `.tla` actions, guards, or `await` boundaries (and `.view.mjs` labels if states/actions changed) from the code before rerunning.
3. Re-run `/statechart` into a fresh scratch directory outside the repo.
4. Confirm the updated check can still fail by temporarily breaking a guarded check in a scratch test or mutant, then confirm the real code passes cleanly.
5. Update the sync commit hash in the `.tla` header and in this `SKILL.md` (or run `/maintain-formal-verification-skill`).

## Scope, bounds, and omissions

- **`DshFsSandboxGrants`:** 1 session, 1 `global-rw` mount, up to 2 overlapping `reconcileSession` runs; omits Cordis service hot-restart re-entry and `skills`/`guard`/`sse` interiors beyond their identical owner-lock registration.
- **`DshFsBidirectionalSync`:** 1 existing record (`hostEdits <= 2`, `extEdits <= 1`, `echoExpires <= 1`); omits `new-<slug>.md` draft numbering, cross-project renames, syntax-error `.error.json` lifecycles, and backup restore.
- **`PaseoHubLifecycle`:** 1 Hub relationship, 1 idempotency key, up to 1 reconnect; omits `sendMessage` in-flight dedup, `archive`/`restore` lock interleavings, device login polling, and `evictOverflow`.
- **`HerdrLifecycle`:** `MaxConn = 2`, 1 WS client, 1 stream under Node.js microtask-first ordering; omits re-entrant `dispose()`/`reconnectNow()` inside synchronous `'state'` listeners.
- **`GithubTtlCache`:** 1 key, concurrent SWR/normal/force fetches, 1 strict coalesced caller, `clear()` and `deletePrefix()`; omits multi-key LRU eviction and `materializer.js` disk I/O.
- **`TaskBoardRuntime`:** 1 session, 1 turn, 1 approval request, 1 `agent/error`, 1 `turn/end`; omits cold `hydrateSessions` and `beforeTurnReady` async hook delays.
