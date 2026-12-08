# dsh-plugins verification map

This directory is the maintained source for verifying the user-facing runtime behavior of `dsh-plugins` inside an isolated DeepSeek Harness (`dsh web`) server. Read this index before driving the app, then follow the matching feature recipe.

## Baseline preconditions

- Start an isolated server with `control-dsh-plugins.mjs start --run "$RUN_DIR" --proof "$PROOF_DIR"`.
- Keep `$PROOF_DIR` outside `$RUN_DIR` (for example `/tmp/dsh-plugins-proof-$RUN_ID`) so teardown preserves evidence.
- Run `control-dsh-plugins.mjs doctor --run "$RUN_DIR"` and require exit code `0` with every mounted plugin route and DSH-FS schema marker `ok: true`.
- Never point verification commands at `~/.dsh` or the user's running `dsh --profile web` port.

## Driving conventions

- Start each recipe from a clean isolated `DSH_HOME` or clean up created records at the end of the recipe.
- Treat every command and JSON payload as literal.
- Send all HTTP operations via `control-dsh-plugins.mjs api` so owner cookie auth and `Origin` headers match real browser requests.
- Verify every mutation from two views: the HTTP state route (`GET /*/state`) AND the projected DSH-FS file (`fs-read` / `fs-list`).
- Do not invoke browser automation (`ego-browser`) without explicit user confirmation; report browser UI rendering as unverified when only HTTP + DSH-FS paths were run.

## Proof and skip reporting

- Save every mutating request/response and every read-only verification view into `$PROOF_DIR/<feature>/`.
- Include the `runId`, `gitHead`, feature ID, and entry point used when summarizing proof.
- Report any unreachable path with the attempted command and unmet precondition. Never report a skipped browser entry point as verified via an HTTP recipe.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses four H2 sections in this order:

1. `Sub-features` lists short IDs with one line per behavior.
2. `How to get to it (user POV)` lists every user entry point (Web UI, HTTP route, DSH-FS file).
3. `Driving it with control-dsh-plugins` starts with `Preconditions:` and uses labeled bullets pairing each action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a run.

## Features

- [Task Board](./task-board.md) covers creating, reading, updating via DSH-FS, optimistic `rev` conflict protection, and deleting tasks.
- [Roles](./roles.md) covers builtin role seeding, creating/updating/deleting custom roles, and `fs/roles/<id>/ROLE.md` projection.
- [Memorial](./memorial.md) covers creating a memorial document, adding an annotation, inspecting `fs/memorials/` projection, and deleting it.
- [Prompt Shortcut](./prompt-shortcut.md) covers upserting, pinning, and removing prompt snippets with `fs/snippets/` projection.
- [ACP Workbench](./acp-workbench.md) covers listing providers, saving/removing a custom provider, and verifying `ro/acp/providers/*.yaml` projection.
