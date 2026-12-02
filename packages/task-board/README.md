# dsh-task-board

Local-first Orbit-inspired Kanban and list task board for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) with custom stages, labels, subtasks, bidirectional session linking, automatic pre-step context injection, and Agent read/write tools.

| Item | Details |
| --- | --- |
| Runs in | Host + Web |
| Requires | `@deepseek-ai/dsh-storage-domain` |
| Storage | Host `task_board` storage domain |

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/task-board"
```

Link from a local clone:

```bash
dsh plugin --profile web add "link:$PWD/packages/task-board"
```

## Features

- **Kanban & List Board**: Open **Task Board** from the left sidebar (with an amber badge when linked sessions need attention, or a green badge when turns are ready for review) to switch between Kanban board and list views, group by stage/priority/project/label, slice by swimlanes, sort cards, drag to reorder or move across stages (`Alt`+drag to nest subtasks), and launch new chat sessions from a task via an editable brief preview modal (with optional Git worktree isolation and custom branch name).
- **Custom Stages, Labels & Projects**: Ships with five default stages (`Todo`, `In Progress`, `Review`, `Done`, `Cancelled`) mapped to semantic categories (`unstarted`, `started`, `completed`, `cancelled`). Add, rename, recolor, reorder, collapse, or scope custom stages and labels globally or per project, revert project stages to global defaults, and edit or delete projects with task migration.
- **Conversation Integration**:
  - **Right session panel**: Inspect or edit the session's bound task inline (stage, priority, toggleable subtasks), expand a compact trigger row to create/link tasks when unbound, and jump to or bind tasks mentioned by identifier (`PROJ-12`).
  - **Composer dock**: Displays a compact borderless pill for the bound task below the composer (hidden when unbound) with board jump and a `...` action menu.
  - **Assistant reply action**: Click **To Board** on any assistant message to create a task or append a note using your selected text or the message content read from the Host.
  - **Slash commands, `#` references & Settings**: Use `/board` to open the board, `/task` to search/link/create/unlink tasks, `#` in the composer to reference tasks standalone (or alongside other `#` menu plugins) for automatic context injection via `agent/pre-step`, and **Settings -> Task Board** for global behavior toggles.
- **Agent Tools**:
  - **`board_read`**: `schema`, `current`, `list`, `get`.
  - **`board_write`**: `create`, `bulk_create`, `update`, `move`, `bulk_update`, `delete`, `add_subtask`, `add_note`, `update_note`, `delete_note`, `link_session`, `unlink_session`, stage/label/project management (including `delete_project` and `reset_project_stages`), with `expectedVersion` optimistic concurrency checks.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/task-board) for full details.
