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

- **Kanban & List Board**: Open **Task Board** from the left sidebar (with an amber badge counting linked sessions waiting for attention or review) to switch between Kanban board and list views, group by stage/priority/project/label, slice by swimlanes, drag cards across columns or nest subtasks, and launch new chat sessions directly from a task (with optional Git worktree isolation).
- **Custom Stages & Labels**: Ships with five default stages (`Todo`, `In Progress`, `Review`, `Done`, `Cancelled`) mapped to semantic categories (`unstarted`, `started`, `completed`, `cancelled`). Add, rename, recolor, reorder, collapse, or scope custom stages and labels globally or per project.
- **Conversation Integration**:
  - **Right session panel**: Inspect or edit the session's bound task inline (stage, priority, toggleable subtasks), create/link tasks from the chat, and jump to or bind tasks mentioned by identifier (`PROJ-12`).
  - **Composer dock**: Displays a compact pill for the bound task below the composer (hidden when unbound) with quick board jump and unlink actions.
  - **Assistant reply action**: Click **To Board** on any assistant message to create a task or save an excerpt as a note on the bound task.
  - **Slash commands & `#` references**: Use `/board` to open the board, `/task` to search/link/create tasks, and `#` in the composer to insert task identifiers that trigger automatic context injection via `agent/pre-step`.
- **Agent Tools**:
  - **`board_read`**: `schema`, `current`, `list`, `get`.
  - **`board_write`**: `create`, `bulk_create`, `update`, `move`, `bulk_update`, `delete`, `add_subtask`, `add_note`, `link_session`, `unlink_session`, stage/label/project management, with `expectedVersion` optimistic concurrency checks.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/task-board) for full details.
