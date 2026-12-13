# dsh-annotations

Annotate Git changes, AI replies, and your own messages in DeepSeek Harness (DSH). Pending annotations live in a compact tray above the composer and are injected automatically into the next turn via `agent/pre-step` as a collapsible `ContextInjectionRow`, backed by immutable per-turn DSH-FS read-only snapshots.

## Features

- **Unified text selection bar**: extends the native chat selection floating bar with side-by-side **Quote text | Annotate** actions (plus `Cmd/Ctrl+Shift+A`), distinguishing AI replies from your own messages and anchoring excerpts with surrounding context.
- **Git diff integration**: adds an **Annotate** action to Forge diff line comments (`forge.diff.comment.actions`), file-level annotation via `forge.changes.file.menu`, and inline annotation cards via `forgeChanges.registerAnnotations` + `forge.diff.line.annotation`.
- **Composer dock tray**: shows pending annotations (`A1`, `A2`, ...) above the input box with per-item enable/disable toggles, click-to-jump with CSS Custom Highlight API, edit, re-queue from sent history, clear, and one-click send.
- **Implicit `agent/pre-step` injection & 1,024-byte threshold**: on step 1 of the next user turn, runs `annotateOutdatedItems()`, writes an immutable batch file, and injects before the first user message (`source.kind = 'annotations'`). Payloads `<= 1,024` bytes are inlined as `<user-annotations>`; larger payloads inject a compact `<annotations ... path="..." />` pointer to the immutable batch file. Only unchanged draft versions are marked `consumed` after the injected `user/message` lands in `session/event`.
- **Limits and recovery**: Notes can contain up to 2,000 UTF-16 code units. The dock previews the enabled drafts that fit the 20-item, 24 KiB formatted context budget. On delivery, excess drafts are held until you choose **Attach**. Undo restores the deleted records, including their sent turn and enabled state, without queuing sent notes again.

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/annotations"
```

## Storage & DSH-FS Read-Only Views

- **Authoritative storage**: stored per session in DSH `storageDomain` (`annotations`), bounded to 120 sessions and 80 annotations per session with runtime pruning.
- **Session read-only views (`~/.dsh/run/<sessionId>/view/annotations/`)** (one-way Host export, never registered writable, cleaned on session archive):
  - `turn-<turn>-<batchId>.jsonl`: immutable per-turn dispatch snapshot (prevents empty-before-read races when `pending.jsonl` refreshes after `consumed`).
  - `pending.jsonl`: current pending draft view for observation.
  - `all.json`: full session annotations snapshot (up to 80 entries).
