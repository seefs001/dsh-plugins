# dsh-memorial

Markdown-first visual review briefs ("奏折") for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH): read scannable Markdown briefs with inline charts and diagrams, draw freehand canvas annotations directly over the document, and send targeted feedback back to native or ACP conversations with clickable jump-back chips.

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

- **Markdown-First Briefs & Inline Visuals**: Open the cross-session Memorial inbox in the left sidebar or switch to the **Memorial** view (`conversation.view`) inside any session. Each revision renders clean Markdown (`body`) that seamlessly mixes inline ```` ```chart ```` JSON specs (`hbar`, `bar`, `line`, `donut` SVG charts with source toggle), ```` ```mermaid ```` flowcharts, and sanitized ```` ```svg ```` diagrams, while preserving backwards compatibility with legacy structured briefs and attached plans, diffs, or canvas previews (up to 256 KiB via `/memorial/artifact`).
- **Freehand Canvas Annotations**: Annotate directly on top of the document using a Figma-like floating toolbar: freehand pen (`P`), box region (`R`), circle (`O`), arrow (`A`), pin note (`T`), or text selection (`V`), with three ink colors, undo (`Cmd/Ctrl+Z`), and layer visibility toggle. Each mark automatically anchors to nearby text, opens a non-blocking inline popover for an optional note and intent tag (`fix`, `spec`, `evidence`, `question`), and never blocks reading or scrolling.
- **Non-Blocking Generation & Independent Model Settings**: Configure a dedicated DSH model, reasoning effort, and custom prompt in DSH native Settings (`settings.section`, persisted via `/memorial/settings`). Clicking **Generate** or **Update** (`POST /memorial/generate`) runs asynchronously in the background with an inline cancel button without locking the UI or polluting chat history, and skips virtual `acp-*` engines automatically.
- **One-Click Dispatch & Clickable Chat Jump-Back**: Reply from a single-line bottom composer with **Send Revision** (`revise`), **Ask Only** (`ask-only`), or optional Side Chat without confirmation modals; active sessions queue messages cleanly. Every dispatched message begins with a native clickable `ReferenceChip` (`[[memorial:<id>@v<ver>#<ids>|<title>]]`) in chat that jumps directly back to the exact memorial revision and highlights the referenced annotations. Unsent draft annotations are also injected automatically into the next manual turn via `agent/pre-step`.
- **Zero-Token Artifact Collection**: Gather existing `deliverables/presented` files, `exit_plan_mode` plans, `workspace/changes` diffs, and `.dsh/canvases/` files from any session without re-running a model (`POST /memorial/collect`).
- **Native & ACP Agent Tools**: Exposes the `memorial` authoring skill alongside `memorial_submit` and `memorial_read`. When paired with `dsh-acp-workbench`, both tools are bridged automatically to ACP CLI sessions via `dsh_mcp` (`server="memorial"`) with zero cross-plugin hard dependency.

## Storage

Stored on the Host in the `memorial` storage domain (`~/.dsh/storages`), bounded to 160 memorials, 6 revisions (up to 64 KiB Markdown body per revision), 16 sections, 40 evidence items, 24 attachments, and 80 annotations per memorial with periodic runtime pruning.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/memorial) for full details.
