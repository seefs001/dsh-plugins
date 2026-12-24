# dsh-task-board

Local-first Orbit-inspired Kanban and list task board for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) with custom stages, labels, subtasks, rich spec editor with image attachments, bidirectional session linking, DSH-FS Markdown sync (`~/.dsh/fs/board/`), and pre-step pointers.

| Item | Details |
| --- | --- |
| Runs in | Host + Web |
| Requires | `@deepseek-ai/dsh-storage-domain` |
| Storage | DSH-FS `~/.dsh/fs/board/` + `~/.dsh/ro/board/runtime.json` (retains Host `task_board` storage domain for rollback) |

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/task-board"
```

Link from a local clone:

```bash
dsh plugin --profile web add "link:$PWD/packages/task-board"
```

## Features

- **Kanban, List, Focus & Routines Board**: Open **Task Board** from the left sidebar (with an amber badge when linked sessions need attention, or a green badge when turns are ready for review) to switch between Kanban board, list, triage focus, and **Routines** (reusable periodic/on-demand tasks with optional cadence freshness reminders, pinned templates, default model/worktree settings, 1-click task creation + chat launch, run history tracking, and "Save as routine" from any existing task). Group by stage/priority/project/label, slice by swimlanes, sort cards, drag to reorder or move across stages (`Alt`+drag to nest subtasks), and launch new chat sessions from a task via an editable brief preview modal (with optional Git worktree isolation and custom branch name).
- **DSH-Native Workspace Experience**: Adopts DSH platform primitives and modules directly with zero extra dependencies: DockKit resizable/swappable/floatable split layouts in Spec Studio, Task Detail Drawer, and wide Triage Focus view; `@tanstack/react-virtual` virtualization for long Kanban columns, list groups, focus queues, and routines grids; rich file preview (`DetailDocument`, `JsonTree`, syntax-highlighted `CodeBlock` with diff mode, `FileTypeIcon`, `PathLabel`) plus one-click jump to DSH's native Document Preview sidebar; `HoverCard` task previews, `RiskConfirmation` destructive guards, `ShortcutKeys`, and `Pill` / `SegmentedControl` filters.
- **Custom Stages, Labels & Projects**: Ships with six default stages (`Todo`, `In Progress`, `Needs Me`, `Review`, `Done`, `Cancelled`) mapped to semantic categories (`unstarted`, `started`, `completed`, `cancelled`), with configurable turn-end auto-move (`off | waiting | review`) and turn-start return to `In Progress`. Add, rename, recolor, reorder, collapse, or scope custom stages and labels globally or per project, revert project stages to global defaults, and edit or delete projects with task migration.
- **Conversation Integration**:
  - **Task IDs in replies**: Stock DSH 0.3.0-rc.4 displays IDs such as `PROJ-12` as text. Use `/task` to find the task. Clients with inline Markdown extensions let you click a matching ID directly.
  - **Right session panel**: Inspect or edit the session's bound task inline (stage, priority, toggleable subtasks), expand a compact trigger row to create/link tasks when unbound, and jump to or bind tasks mentioned by identifier (`PROJ-12`).
  - **Composer dock**: Displays a compact borderless pill for the bound task below the composer (hidden when unbound) with board jump and a `...` action menu.
  - **Assistant reply action**: Click **To Board** on any assistant message to create a task or append a note using your selected text or the message content read from the Host.
  - **Slash commands, `#` references & Settings**: Use `/board` to open the board, `/task` to search/link/create/unlink tasks, `#` in the composer to reference tasks standalone (or alongside other `#` menu plugins) for automatic context injection via `agent/pre-step`, and **Settings -> Task Board** for global behavior toggles.
- **Spec Sync Hard-Gate, Evidences & As-Built Write-Back**:
  - **Published Spec Drift Gate (`specRev` / `publishedSpecRev`)**: Debounced Spec Studio autosave bumps `rev` and `specRev` without interrupting active agents. Click **Sync spec** in Spec Studio when ready to advance `publishedSpecRev`. Per-project `staleGate` (`off | warn | block`, default `block`) enforces Tier 1 (`agent/pre-step` top warning), Tier 2 (`tools/pre-execute` blocks mutating tools until the agent reads the latest `tasks/<KEY>-<N>.md` to auto-ack or calls `POST /task-board/ack-spec`), and Tier 3 (blocks agent completion while stale). Live binding state projects to `~/.dsh/ro/board/runtime.json`, paired with a zero-dependency external CLI hook at `scripts/stale-spec-hook.mjs`.
  - **Structured Verification Evidences (`evidences`)**: Configure per-project `requiredEvidences` (e.g. `check`, `runtime_verify`, `merge`, `staging_preview`, `staging_verify`) and record structured `evidences[]` in task frontmatter or the Task Inspector. Agents moving a task to a `completed` stage with missing evidences are rejected (`missing_evidences`), while humans in the Web UI get a confirmation modal with explicit `forceComplete` override.
  - **As-Built Write-Back & Stale-Ref Patrol**: Trigger **Write As-built** (`POST /task-board/as-built`) on Review/Done tasks to distill Git diff, notes, evidences, and read-only session context into an idempotent `## As-built · Deviations from Plan` section (with deterministic fallback when no LLM is configured). Use `scripts/patrol-stale-refs.mjs` for read-only doc link checks and optional `instruction` task creation.
- **DSH-FS v2 File Interface**: Projects `_SCHEMA.md`, `.migrated.json`, projects/stages/labels/settings (`schema/*.yaml`), read-only image asset metadata (`schema/assets.json`), task Markdown specs (`tasks/<KEY>-<N>.md` with immutable `uid`, optional `routineId`, and `rev` optimistic locking), editable notes (`tasks/<KEY>-<N>.notes.jsonl`), create-only drafts (`tasks/new-<slug>.md` with rename ledger `tasks/_created.jsonl`), reusable routine templates (`routines/<id>.md` with YAML frontmatter + Markdown prompt), session bindings (`sessions/<sessionId>.json`), and read-only session runtime (`~/.dsh/ro/board/runtime.json`). Modifying a project's `cwd` in `schema/projects.yaml` only sets the target directory for manual session launch and never implicitly calls `sandboxPolicy.registerWritableRoot`. Supports sync write validation via `dsh-pi-tools`, `fs.watch` conflict/error sidecars for external editors/ACP CLIs, 1,024-byte `agent/pre-step` pointer threshold (`<dsh-task-pointers>` covering active and mentioned tasks), and live Web UI refresh via tool-card path hooks plus shared `/dsh-fs/events`.
- **Chief of Staff Desk Filtering (optional)**: When `dsh-chief-of-staff` is enabled with multiple desks, Task Board adds a **Chief of Staff Desk** selector to the header and filter bar (staying hidden when `dsh-chief-of-staff` is absent or only a single desk exists). Picking a desk scopes projects, Kanban/List/Focus tasks (matching both claimed projects and desk-dispatched sessions), routines, attention counters, new-task defaults, and the top-bar Chief of Staff jump button; jumping from a Chief of Staff desk opens the board pre-filtered to that desk.
- **Legacy Agent Tools (opt-in fallback)**: `board_read` and `board_write` remain registered and are soft-retired into `optInTools` + `codemodeTools` in `dsh-pi-tools` (and hidden by default in `dsh-acp-workbench` unless `DSH_ACP_EXPOSE_RETIRED_TOOLS=1`) so agents prefer direct DSH-FS file reads and edits.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/task-board) for full details.
