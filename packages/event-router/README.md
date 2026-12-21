# dsh-event-router

Unified event routing, 4-level noise suppression, anti-echo loop guard, three-state circuit breaker, outbound webhook delivery, and coarse-grained control facade tools for DeepSeek Harness (DSH).

## Features

Archiving a session clears its active notices and cancels pending Bark deliveries. If the host unloads an idle agent to save memory, its notices stay active.

- **Unified Event Envelope (`lib/envelope.js`)**: Normalizes events from `task-board`, `paseo-hub`, `artifacts`, `acp-workbench`, `herdr`, and the shared `session-lifecycle.v1` bus into frozen, redacted `DshEventEnvelope v1` objects with stable `dedupeKey`.
- **4-Level Attention Rules (`lib/rules.js`)**: Evaluates `silent`, `auto_exec`, `digest`, and `wake_owner` rules plus temporary snoozes (TTL <= 24h) persisted in `~/.dsh/fs/router/{rules.yaml,state.yaml,_SCHEMA.md}`. Includes built-in `suppress_non_dispatched_closed_task` to keep non-dispatched closed tasks silent.
- **Anti-Echo Loop Guard & Three-State Circuit Breaker (`lib/loop-guard.js`)**: Suppresses intermediate events originated by external bots (callback on terminal states only), enforces `causationId` / `correlationId` / `hop <= 2`, LRU deduplication (60s normal / 10m terminal), per-entity webhook cooldown (max 2 / 5m), and `normal` / `quiet` / `freeze` modes (`freeze` unlock is local owner only).
- **Outbound Webhook Delivery (`lib/webhook.js`)**: Supports HMAC-SHA256 (`X-DSH-Timestamp` + `X-DSH-Signature: v1=...`), Bearer token, custom header, and combined auth via `ctx.credentials('event-router/webhook')`, optional lightweight payload field mapping template, `redirect: 'error'`, 8s timeout, bounded queue (200), 3 backoff retries (network / 429 / 5xx only), auto-pause after 5 consecutive failures, and redacted JSONL audit logs at `~/.dsh/ro/logs/event-router-webhook.jsonl`.
- **Coarse-Grained Control Facade (`lib/facade.js`)**: Discovers `chief-of-staff`, `task-board`, and `artifacts` via optional `globalThis[Symbol.for(...)]` bridges (safe fallback when absent) and registers `dsh_pulse`, `dsh_inspect`, `dsh_act`, and `dsh_propose` with code-level L1/L2/L3 guardrails (3A default: `dispatch_task` routes to L3 approval until `policy.allowGrokDispatchL2: true` and `policy.allowedDispatchProjects` are enabled in `rules.yaml`).

## Local Owner HTTP Endpoints

All endpoints require local owner authentication:

- `GET /event-router/state`: Compact router status, active mode, counts, webhook status (secrets masked), and recent redacted alerts/events.
- `POST /event-router/mode`: Switch circuit breaker mode (`normal` | `quiet` | `freeze`, optional `reason` and `resumeWebhook: true`). Only local owner requests can unlock `freeze`.
- `POST /event-router/webhook`: Update non-secret webhook policy fields and store/clear encrypted credentials in `event-router/webhook`.
- `POST /event-router/test-webhook`: Send a single synchronous test webhook and return status + latency.

## Paseo Hub Trigger Templates

Four `manual.run` + `mcp.expose: true` trigger templates compatible with `paseo-hub` live under `templates/paseo-triggers/`:

- `dsh-pulse.yaml` -> MCP tool `dsh_pulse`
- `dsh-inspect.yaml` -> MCP tool `dsh_inspect`
- `dsh-act.yaml` -> MCP tool `dsh_act`
- `dsh-propose.yaml` -> MCP tool `dsh_propose`

Copy the templates into `~/.dsh/fs/paseo/triggers/`, set your daemon slug, workspace `cwd`, and fast model ID, then validate and install with `paseo_sync`.

`dsh_propose` submits an artifact for review. It returns an error if the Foldwork bridge is unavailable. An L3 block can still produce a local approval request without an artifact. The router records `artifacts/submitted` as `artifacts.submitted` and shows a notice linking to the artifact. Submission is not approval. To read the current review status, use `dsh_inspect` with `kind: "artifact"` and the bare artifact ID as `ref`.
