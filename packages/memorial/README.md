# dsh-memorial

Result-first memorial briefs ("奏折") for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH): review conclusions, specs, comparisons, evidence gaps, and workspace artifacts without scrolling chat history, add intent-tagged annotations, pick decisions, and dispatch controlled revisions or read-only follow-ups.

| Item | Details |
| --- | --- |
| Runs in | Host + Web |
| Requires | `@deepseek-ai/dsh-storage-domain` |
| Storage | Host `memorial` storage domain |

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/memorial"
```

Link from a local clone:

```bash
dsh plugin --profile web add "link:$PWD/packages/memorial"
```

## Features

- **Memorial Inbox & Session View**: Open the cross-session Memorial inbox in the left sidebar or switch to the **Memorial** view (`conversation.view`) inside any session. Each memorial leads with a four-part summary (conclusion, concrete impact, unverified gaps, and optional decision prompt), followed by structured sections (`markdown`, `comparison`, `evidence-list`, `decision`), explicit evidence labels (`verified`, `observed`, `reported`, `unverified`, `inconclusive`, `stale`), and revision history.
- **Collect Existing Session Artifacts**: Gather existing outputs from any session without re-running the model (`POST /memorial/collect`), pulling `deliverables/presented` files, `exit_plan_mode` submitted plans, `workspace/changes` diff snapshots, `canvas_write` and `<cwd>/.dsh/canvases/*.canvas.{tsx,html,svg}` canvases, plus the latest assistant summary. Preview declared or workspace text, Markdown, and canvas files safely via `/memorial/artifact` (up to 256 KiB per preview).
- **Independent Model Generation & Custom Prompts**: Configure a separate DSH model, reasoning effort, and custom prompt in DSH native Settings (`settings.section`, persisted via `/memorial/settings`). Generate or regenerate a structured Memorial in the background (`POST /memorial/generate`) without adding messages to the original chat, and override the model or prompt for any single run. Saved custom prompts also apply when the main session loads the `memorial` skill.
- **Intent-Tagged Annotations & Decisions**: Add text-selection or block-level annotations (`Z1`, `Z2`, ...) tagged with an intent (`fix`, `spec`, `evidence`, or `question`), toggle draft items on or off, requeue sent annotations, and select single- or multi-choice options in `decision` sections.
- **Controlled Dispatch & `agent/pre-step` Injection**: Send selected decisions and enabled draft annotations back to the linked session via `/memorial/dispatch` in either `revise` mode (apply targeted changes and publish a new memorial version) or `ask-only` mode (explain rationale or trade-offs without editing files or running Git writes). Dispatch blocks with `409 session_busy` if the target session is running or waiting for input unless explicitly forced. Enabled draft annotations are also injected automatically into the next manual user turn via `agent/pre-step` as a `<memorial-feedback>` block and marked `sent` once confirmed by `session/event`.
- **Agent Tools & Skill**: Exposes the `memorial` authoring skill to agents alongside two Host tools:
  - **`memorial_submit`**: create or publish the next version of a session memorial (`summary`, `sections`, `evidence`, `attachments`, `reviewStatus`, `keepPreviousAttachments`).
  - **`memorial_read`**: read `current`, `list` (optionally filtered by `reviewStatus`), or `get` by `memorialId`, including picked decisions and user annotations.

## Storage

Stored on the Host in the `memorial` storage domain (`~/.dsh/storages`), bounded to 160 memorials, 6 revisions, 16 sections, 40 evidence items, 24 attachments, and 60 annotations per memorial with periodic runtime pruning.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/memorial) for full details.
