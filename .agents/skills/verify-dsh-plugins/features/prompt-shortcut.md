# Prompt Shortcut

Prompt Shortcut lets a user save, pin, and delete reusable prompt snippets through the DSH Web UI, HTTP `/prompt-shortcut/op`, and `fs/snippets/`.

## Sub-features

- `snip-upsert` saves a new snippet via `POST /prompt-shortcut/op` (`upsert`) and projects `fs/snippets/<id>.md` + `_meta.yaml`.
- `snip-pin` toggles pinned status via `POST /prompt-shortcut/op` (`pin`).
- `snip-remove` deletes a snippet via `POST /prompt-shortcut/op` (`remove`) and updates `GET /prompt-shortcut/state`.

## How to get to it (user POV)

- Open the Prompt Shortcut drawer/popover in the DSH composer to insert, pin, or edit snippets.
- Call `GET /prompt-shortcut/state` and `POST /prompt-shortcut/op`.
- Read or edit `fs/snippets/_meta.yaml` and `fs/snippets/<safeId>.md`.

## Driving it with control-dsh-plugins

Preconditions:

- Isolated server is running with `prompt-shortcut` mounted and `control-dsh-plugins.mjs doctor --run "$RUN_DIR"` exits `0`.

- **Upsert snippet.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method POST --path /prompt-shortcut/op --body '{"action":"upsert","item":{"id":"verify-snip","title":"Verify Snippet","body":"Check all invariants before shipping."}}' --expect-status 200 --out prompt-shortcut/01-upsert.json`. Response `items` includes `verify-snip`.
- **Pin snippet and confirm state.** Run `api --run "$RUN_DIR" --method POST --path /prompt-shortcut/op --body '{"action":"pin","id":"verify-snip","pinned":true}' --expect-status 200 --out prompt-shortcut/02-pin.json` and `api --run "$RUN_DIR" --method GET --path /prompt-shortcut/state --expect-status 200 --out prompt-shortcut/03-state.json`. `items[0].pinnedAt` is non-zero.
- **Confirm DSH-FS projection.** Run `wait-fs --run "$RUN_DIR" --path fs/snippets/_meta.yaml --contains "verify-snip"` and `fs-read --run "$RUN_DIR" --path fs/snippets/_meta.yaml --out prompt-shortcut/04-meta.yaml`.
- **Remove snippet and verify.** Run `api --run "$RUN_DIR" --method POST --path /prompt-shortcut/op --body '{"action":"remove","id":"verify-snip"}' --expect-status 200 --out prompt-shortcut/05-remove.json`. `items` no longer contains `verify-snip`.

## Gotchas

- The delete action name is `"remove"`, not `"delete"`.
- `upsert` requires `item.id`, `item.title`, and `item.body`; missing fields return HTTP `400`.
