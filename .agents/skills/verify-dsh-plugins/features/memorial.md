# Memorial

Memorial lets a user create structured decision briefs and boards, add review annotations, and persist them both in HTTP `/memorial/state` and under `fs/memorials/<id>/`.

## Sub-features

- `mem-create-doc` creates a manual memorial document via `POST /memorial/op` (`create_document`).
- `mem-fs-project` writes `fs/memorials/<id>/brief.md` and updates `fs/memorials/_index.yaml`.
- `mem-annotate` adds an annotation to the memorial and reflects it in `GET /memorial/state`.
- `mem-delete` deletes the memorial and removes it from both HTTP state and `_index.yaml`.

## How to get to it (user POV)

- Open the Memorial panel in DSH Web UI to create, review, and annotate briefs or boards.
- Call `GET /memorial/state` and `POST /memorial/op`.
- Read or edit `fs/memorials/<id>/brief.md` and `fs/memorials/_index.yaml`.

## Driving it with control-dsh-plugins

Preconditions:

- Isolated server is running with `memorial` mounted and `control-dsh-plugins.mjs doctor --run "$RUN_DIR"` exits `0`.

- **Check initial state.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method GET --path /memorial/state --expect-status 200 --out memorial/01-initial-state.json`. Response returns `ok: true` and an empty `memorials` list.
- **Create manual document.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method POST --path /memorial/op --body '{"action":"create_document","title":"Verification Brief","body":"# Scope\nVerify live persistence."}' --expect-status 200 --out memorial/02-create.json`. Response returns `ok: true` and the new memorial ID.
- **Confirm DSH-FS projection.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs wait-fs --run "$RUN_DIR" --path fs/memorials/_index.yaml --contains "Verification Brief"` and `fs-read --run "$RUN_DIR" --path fs/memorials/_index.yaml --out memorial/03-index.yaml`. Both `_index.yaml` and `fs/memorials/<id>/brief.md` contain the document.
- **Delete memorial and confirm cleanup.** Run `api --run "$RUN_DIR" --method POST --path /memorial/op --body '{"action":"delete_memorial","memorialId":"<id>"}' --expect-status 200 --out memorial/04-delete.json` and `api --run "$RUN_DIR" --method GET --path /memorial/state --expect-status 200 --out memorial/05-state-after-delete.json`. `memorials` is empty again.

## Gotchas

- `create_document` requires a non-empty `body` string; omitting `body` returns HTTP `400`.
- `fs/memorials/` files sync asynchronously; wait with `wait-fs` before reading `_index.yaml` or `brief.md`.
