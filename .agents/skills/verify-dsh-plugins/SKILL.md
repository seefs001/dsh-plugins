---
name: verify-dsh-plugins
description: Launch an isolated DeepSeek Harness (dsh web) instance loading local dsh-plugins packages, drive real plugin HTTP APIs and DSH-FS host projections end to end, capture surviving proof artifacts, and clean up without touching ~/.dsh or the user's running web server. Use whenever verifying runtime behavior of any plugin in dsh-plugins.
---

# Verify dsh-plugins

Drive real `dsh-plugins` packages inside an isolated, disposable DeepSeek Harness (`dsh web`) server. This verifies live Cordis plugin startup, HTTP endpoints, owner-cookie authentication, optimistic concurrency, and bidirectional DSH-FS host projections without touching `~/.dsh` or the user's active `dsh --profile web` instance.

- **Primary surface:** Live `dsh web` server loading repo plugins via `link:` into an isolated `DSH_HOME`, exposing authenticated HTTP routes (`/task-board/*`, `/roles/*`, `/artifacts/op`, `/prompt-shortcut/*`, `/acp-workbench/*`), DSH-FS files (`$DSH_HOME/fs/*` and `$DSH_HOME/ro/*`), and the Web UI HTML/client bundles (`/`).
- **Secondary surfaces:** Documentation site (`apps/docs`, `pnpm run docs:dev` / `pnpm run docs:typecheck`) and static repo verification (`pnpm run check`, `node scripts/verify-changed.mjs --pkg <name>`).
- **Isolation:** Every run creates its own `/tmp/dsh-plugins-verify-<run-id>` (`DSH_HOME` inside it) and binds `127.0.0.1:0` (OS-assigned ephemeral port). Multiple runs can execute side by side. Never drive the user's `~/.dsh` or active `dsh --profile web` server.

## Launch

Run from the repository root (`$PWD`):

```bash
RUN_ID="run-$(date +%s)"
RUN_DIR="/tmp/dsh-plugins-verify-$RUN_ID"
PROOF_DIR="/tmp/dsh-plugins-proof-$RUN_ID"

node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs start \
  --run "$RUN_DIR" \
  --proof "$PROOF_DIR"
```

Pass `--plugins task-board,roles,...` to mount a custom subset of packages under `packages/<name>` (default: `task-board,roles,artifacts,prompt-shortcut,acp-workbench`). If you edited `packages/<name>/src/client*.js`, rebuild client bundles first with `node scripts/verify-changed.mjs --pkg <name>` (or `pnpm run build:clients`).

What `start` does from an empty `DSH_HOME`:
1. Seeds a fresh `verify` profile from the shipped `web` template (`dsh --profile verify --from-default-profile web --dump-config`) with isolated `DSH_HOME` and `DSH_AUTH_DIR` (`$DSH_HOME/auth`).
2. When session authentication (`@deepseek-ai/dsh-host-authentication-session`, DSH 0.4.0-rc.1+) is active, provisions a disposable local user (`verify`) with an ephemeral per-run password via `dsh auth set-user --password-stdin --data-dir "$DSH_HOME/auth"`.
3. Links the requested local packages (`dsh plugin --profile verify add link:...`).
4. Boots `dsh --profile verify --host 127.0.0.1 --port 0 --no-open` in a detached process group and waits for the `dsh web: http://127.0.0.1:<port>` (or legacy `/?token=<token>`) ready line.
5. Authenticates to obtain the `HttpOnly` owner session cookie: `POST /auth/login` (`Origin: <baseUrl>`, JSON `{ username, password }`) on session-auth hosts, or `GET /?token=...` (`303 See Other` + `Set-Cookie`) on legacy token-auth hosts.
6. Polls every mounted plugin's state route until HTTP `200` and waits for its DSH-FS schema/projection files to appear.
7. Writes instance metadata to `$RUN_DIR/instance.json` (`0600`, without persisting the plaintext password) and prints a JSON summary (`pid`, `gitHead`, `baseUrl`, `authMode`, `runDir`, `dshHome`, `proofDir`, `plugins`).

## Doctor

Run this read-only check once after launch. It reports all independent checks together. Repeat only when the server or its mounts may have changed:

```bash
node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs doctor --run "$RUN_DIR"
```

Doctor exits `0` only when:
- The recorded PID is alive.
- `GET /` with the stored owner cookie returns HTTP `200` and the Web UI shell HTML (`> 1000` bytes).
- Every mounted plugin's `GET /*/state` route returns HTTP `200`.
- Every mounted plugin's DSH-FS schema or read-only projection file exists under `$RUN_DIR/dsh-home`.

## Drive

Drive the live server through `control-dsh-plugins.mjs` and follow the feature recipes in [features/README.md](./features/README.md).

- **HTTP GET / POST:** `api` sends the owner session cookie and, on non-GET methods, sets `Origin: <baseUrl>` and `Content-Type: application/json` to pass DSH's browser-trust fence.
  ```bash
  node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api \
    --run "$RUN_DIR" --method GET --path /task-board/state \
    --expect-status 200 --out task-board/01-initial-state.json
  ```
- **DSH-FS inspection and edits:** `fs-list`, `fs-read`, `fs-write`, and `wait-fs` operate strictly inside the disposable `$RUN_DIR/dsh-home` (paths escaping `DSH_HOME` are rejected).
  ```bash
  node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs wait-fs \
    --run "$RUN_DIR" --path fs/board/tasks/TASK-1.md --contains "title:"
  node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs fs-read \
    --run "$RUN_DIR" --path fs/board/tasks/TASK-1.md --out task-board/02-task-1.md
  ```
- **Browser UI visual / interaction checks (optional, gated):** The live isolated server serves the full DSH Web UI at `baseUrl` (`instance.json`). Under user global rules, **do not invoke `ego-browser` or any browser automation tool without explicit user approval** stating the verification target and scope. When browser verification is not authorized, complete the live HTTP + DSH-FS + Web shell verification above and explicitly list browser rendering/interaction as unverified.

## Batch feature checks

Before running a full scenario, validate the fixture and its prerequisites once. For each stable state, capture the response or authorized UI snapshot once. Run independent checks on it together with [collectChecks](./scripts/collect-checks.mjs). Keep navigation, writes, and dependent checks sequential. Each probe returns `{ ok: boolean, ...evidence }`. Exceptions become named failures. Use only non-sensitive evidence and errors.

```js
const checks = await collectChecks({
  status: () => ({ ok: response.status === 200, status: response.status }),
  projection: () => ({ ok: projected.rev === expectedRev, rev: projected.rev }),
})
console.log(JSON.stringify(checks))
if (checks.some(check => !check.ok)) process.exitCode = 1
```

Keep the failure report and any authorized screenshots in `$PROOF_DIR`. Recheck failed prerequisites first. After two failures at the same point, inspect the saved evidence and improve the failing probe before another run. Rerun affected checks after fixing the cause.

## Evidence

Proof artifacts are written under `$PROOF_DIR` (default `/tmp/dsh-plugins-proof-<run-id>`), intentionally outside `$RUN_DIR` so cleanup never deletes evidence.

Proof standards:
- Exercise the real user-facing HTTP routes and real DSH-FS files, never internal test stubs or private setters.
- Capture both the mutating request/response AND a second read-only view (`GET /*/state` plus the projected `$DSH_HOME/fs/...` or `$DSH_HOME/ro/...` file on disk).
- Verify negative/guard paths when applicable (for example, writing a stale `rev` to DSH-FS produces `*.conflict.md` without clobbering the canonical task file).
- Keep the exact feature ID, run ID, and `gitHead` in proof filenames or summaries. Never mark a skipped entry point (such as unapproved browser clicks) as verified.

## Cleanup

Always run cleanup after both passing and failed runs:

```bash
node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs stop --run "$RUN_DIR"
```

Cleanup:
- Sends `SIGTERM` (and `SIGKILL` after 5s if still alive) **only to the recorded process group PID** from `$RUN_DIR/instance.json`. Never kills by process name (`pkill dsh` is forbidden because it would kill the user's own DSH session).
- Removes `$RUN_DIR` (including the disposable `DSH_HOME`, profile, and server log).
- Refuses to run if `$PROOF_DIR` was placed inside `$RUN_DIR`, ensuring proof artifacts always survive teardown.

After cleanup, confirm `$PROOF_DIR` still exists and contains the captured files.

## Helpers

Executable script: [control-dsh-plugins.mjs](./scripts/control-dsh-plugins.mjs)

| Command | Purpose | Key flags |
| --- | --- | --- |
| `start` | Create disposable `DSH_HOME`, link repo plugins, boot `dsh web`, authenticate, wait for readiness | `--run <dir>` `--proof <dir>` `--plugins <csv>` |
| `doctor` | Read-only check of PID, Web UI auth, plugin state routes, and DSH-FS mounts | `--run <dir>` |
| `api` | Authenticated HTTP request with `Origin` fence header and optional proof capture | `--run <dir>` `--method <verb>` `--path <route>` `--body <json>` `--expect-status <code>` `--out <rel-proof-file>` |
| `fs-list` | List projected files under disposable `DSH_HOME` | `--run <dir>` `--path <fs\|ro>` |
| `fs-read` | Read a DSH-FS file and optionally save it into `$PROOF_DIR` | `--run <dir>` `--path <rel>` `--out <rel-proof-file>` |
| `fs-write` | Write a DSH-FS file to test filesystem sync or conflict handling | `--run <dir>` `--path <rel>` `--content <str>` or `--from-file <file>` |
| `wait-fs` | Wait for a DSH-FS file (and optional substring) to appear on disk | `--run <dir>` `--path <rel>` `--contains <str>` `--timeout <ms>` |
| `stop` | Stop the exact spawned PID group and remove `$RUN_DIR` while keeping `$PROOF_DIR` | `--run <dir>` |
