# ACP Workbench

ACP Workbench manages external ACP CLI providers (`antigravity`, `claude-code`, `grok-build`, `pi`, and custom providers), exposes `/acp-workbench/state` and `/acp-workbench/op`, and projects read-only provider definitions under `ro/acp/`.

## Sub-features

- `acp-state-list` reads live provider definitions and sessions from `GET /acp-workbench/state` and `POST /acp-workbench/op` (`list`).
- `acp-provider-save` registers a custom provider via `provider-save` and reflects it in `ro/acp/providers/<id>.yaml`.
- `acp-provider-remove` deletes the custom provider via `provider-remove` and removes its read-only projection.

## How to get to it (user POV)

- Open ACP Workbench settings in DSH Web UI to inspect, add, diagnose, or remove external ACP CLI providers.
- Call `GET /acp-workbench/state` and `POST /acp-workbench/op`.
- Inspect read-only projections under `ro/acp/providers/*.yaml` and `ro/acp/templates.json`.

## Driving it with control-dsh-plugins

Preconditions:

- Isolated server is running with `acp-workbench` mounted and `control-dsh-plugins.mjs doctor --run "$RUN_DIR"` exits `0`.

- **Inspect initial state and templates.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method GET --path /acp-workbench/state --expect-status 200 --out acp-workbench/01-state.json` and `fs-read --run "$RUN_DIR" --path ro/acp/templates.json --out acp-workbench/02-templates.json`. Both return valid provider metadata.
- **Save custom provider.** Run `api --run "$RUN_DIR" --method POST --path /acp-workbench/op --body '{"action":"provider-save","provider":{"id":"verify-echo","label":"Verify Echo","command":"/bin/echo","args":["acp"],"models":[]}}' --expect-status 200 --out acp-workbench/03-save-provider.json`.
- **Confirm read-only projection.** Run `wait-fs --run "$RUN_DIR" --path ro/acp/providers/verify-echo.yaml --contains "verify-echo"` and `fs-read --run "$RUN_DIR" --path ro/acp/providers/verify-echo.yaml --out acp-workbench/04-provider.yaml`.
- **Remove custom provider.** Run `api --run "$RUN_DIR" --method POST --path /acp-workbench/op --body '{"action":"provider-remove","providerId":"verify-echo"}' --expect-status 200 --out acp-workbench/05-remove-provider.json` and `api --run "$RUN_DIR" --method POST --path /acp-workbench/op --body '{"action":"list"}' --expect-status 200 --out acp-workbench/06-list-after-remove.json`. `verify-echo` is absent from `providers`.

## Gotchas

- `ro/acp/` is a host-authoritative read-only projection; never edit files under `ro/acp/` directly.
- Provider IDs must match `^[a-z][a-z0-9-]*$` and cannot be removed while any session for that provider still has an active runtime.
- Do not invoke `diagnose`, `models`, or `usage` against real external CLIs unless you explicitly intend to spawn those external binaries and hit upstream endpoints.
