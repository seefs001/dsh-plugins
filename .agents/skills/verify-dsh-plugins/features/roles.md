# Roles

Roles lets a user manage reusable system-prompt roles (builtin and custom) through the DSH Web UI, HTTP `/roles/op`, and projected DSH-FS files (`fs/roles/<id>/ROLE.md`).

## Sub-features

- `roles-builtins` seeds the default builtin roles (`architect`, `code-reviewer`, `debugger`, `tech-writer`) on a fresh `DSH_HOME`.
- `roles-create` creates a custom role via `POST /roles/op` and projects `fs/roles/<roleId>/ROLE.md`.
- `roles-update` edits an existing role's name/prompt and updates both HTTP state and `ROLE.md`.
- `roles-delete` removes a custom role from both HTTP state and `fs/roles/`.

## How to get to it (user POV)

- Open the Roles manager in the DSH Web UI to browse, edit, or select session roles.
- Call `GET /roles/state` and `POST /roles/op`.
- Read or edit `fs/roles/<id>/ROLE.md` in DSH-FS.

## Driving it with control-dsh-plugins

Preconditions:

- Isolated server is running with `roles` mounted and `control-dsh-plugins.mjs doctor --run "$RUN_DIR"` exits `0`.

- **Inspect builtin roles.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method GET --path /roles/state --expect-status 200 --out roles/01-initial-state.json`. Response contains builtin roles including `architect` and `code-reviewer`.
- **Create custom role.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs api --run "$RUN_DIR" --method POST --path /roles/op --body '{"action":"create","role":{"name":"Verification Auditor","prompt":"Verify every claim against live evidence.","skills":[]}}' --expect-status 200 --out roles/02-create.json`. Response returns `result.roleId`.
- **Confirm DSH-FS projection.** Run `node .agents/skills/verify-dsh-plugins/scripts/control-dsh-plugins.mjs wait-fs --run "$RUN_DIR" --path "fs/roles/<roleId>/ROLE.md" --contains "Verification Auditor"` and `fs-read --run "$RUN_DIR" --path "fs/roles/<roleId>/ROLE.md" --out roles/03-role.md`. The projected file contains the new role name and prompt.
- **Delete custom role and confirm state.** Run `api --run "$RUN_DIR" --method POST --path /roles/op --body '{"action":"delete","roleId":"<roleId>"}' --expect-status 200 --out roles/04-delete.json` and `api --run "$RUN_DIR" --method GET --path /roles/state --expect-status 200 --out roles/05-state-after-delete.json`. `<roleId>` no longer appears in `roles`.

## Gotchas

- `POST /roles/op` expects the role payload nested under `"role": { "name", "prompt", "skills" }`, not flat top-level fields.
- Skill names inside `role.skills` must be lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`) with a non-empty `description`.
