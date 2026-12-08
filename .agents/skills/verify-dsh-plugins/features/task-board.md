# Task Board

Task Board lets a user create, edit, move, and delete tasks across the DSH Web UI, HTTP `/task-board/op` API, and projected DSH-FS Markdown files (`fs/board/tasks/<KEY>-<N>.md`) with optimistic `rev` conflict protection.

## Sub-features

- `tb-create` creates a new task via `POST /task-board/op` and allocates a canonical identifier (`TASK-1`).
- `tb-fs-project` projects the new task to `fs/board/tasks/TASK-1.md` with YAML frontmatter (`rev: 1`) and Markdown body.
- `tb-fs-roundtrip` accepts an external edit to `fs/board/tasks/TASK-1.md` with matching `rev` and updates HTTP `/task-board/state` while bumping `rev`.
- `tb-conflict-guard` rejects a stale `rev` write on `fs/board/tasks/TASK-1.md` by emitting `fs/board/tasks/TASK-1.conflict.md` without overwriting the newer task state.
- `tb-delete` removes the task via `POST /task-board/op` and removes its projected file from `fs/board/tasks/`.

## How to get to it (user POV)

- Open the `Board` panel in the DSH sidebar and use the new-task button or task drawer.
- Send authenticated JSON operations to `POST /task-board/op` and read `GET /task-board/state`.
- Edit `fs/board/tasks/<KEY>-<N>.md` (or create `fs/board/tasks/new-<slug>.md`) directly in DSH-FS.

## Driving it with control-dsh-plugins

Preconditions:

- Isolated server is running with `task-board` mounted and `control-dsh-plugins.mjs doctor --run "$RUN_DIR"` exits `0`.
- `GET /task-board/state` starts with zero tasks (`state.tasks` is empty).

- **Create task via HTTP.** Create `TASK-1`. Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method POST --path /task-board/op --body '{"action":"create","title":"Verify task board","description":"Initial spec"}' --expect-status 200 --out task-board/01-create.json`. Response has `ok: true`, `rev: 2`, and `state.tasks` contains `TASK-1`.
- **Confirm HTTP state view.** Read the board state. Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method GET --path /task-board/state --expect-status 200 --out task-board/02-state-after-create.json`. `json.state.tasks[0]` has `projectId: "prj_general"`, `number: 1` (combined with `state.projects[0].key: "TASK"` gives `TASK-1`), `version: 1`, and `title: "Verify task board"`.
- **Confirm DSH-FS projection.** Wait for and read the projected Markdown file. Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs wait-fs --run "$RUN_DIR" --path fs/board/tasks/TASK-1.md --contains "Verify task board"` and `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs fs-read --run "$RUN_DIR" --path fs/board/tasks/TASK-1.md --out task-board/03-task-1-initial.md`. Frontmatter contains `rev: 1` and `title: Verify task board`.
- **Edit via DSH-FS and verify sync.** Update `title` in `fs/board/tasks/TASK-1.md` keeping `rev: 1` intact using `fs-write`, wait for `rev: 2` to be written back with `wait-fs --path fs/board/tasks/TASK-1.md --contains "rev: 2"`, then run `api --method GET --path /task-board/state --expect-status 200 --out task-board/04-state-after-fs-edit.json`. Both the file (`rev: 2`) and `GET /task-board/state` show the updated title.
- **Trigger stale-rev conflict guard.** Write back the earlier `rev: 1` snapshot (`task-board/03-task-1-initial.md`) to `fs/board/tasks/TASK-1.md` with `fs-write --from-file "$PROOF_DIR/task-board/03-task-1-initial.md"`, then run `wait-fs --run "$RUN_DIR" --path fs/board/tasks/TASK-1.conflict.md` and `fs-read --run "$RUN_DIR" --path fs/board/tasks/TASK-1.conflict.md --out task-board/05-conflict.md`. The conflict sidecar appears, and `GET /task-board/state` retains the `rev: 2` title.
- **Delete task and confirm cleanup.** Delete `TASK-1` by its `id` from `02-state-after-create.json`: `api --method POST --path /task-board/op --body '{"action":"delete","taskId":"<task-id>"}' --expect-status 200 --out task-board/06-delete.json`, then check `api --method GET --path /task-board/state --expect-status 200 --out task-board/07-state-after-delete.json`. `state.tasks` is empty again.

## Gotchas

- `POST /task-board/op` requires the `Origin` header matching `baseUrl`; `control-dsh-plugins.mjs api` sets it automatically.
- External DSH-FS writes are debounced by the host watcher; always use `wait-fs` before reading back the bumped `rev` or conflict sidecar.
- Deleting a task through HTTP removes `TASK-1.md`; if you created `TASK-1.conflict.md`, that sidecar is user-owned and stays until explicitly removed or the disposable `RUN_DIR` is torn down.
