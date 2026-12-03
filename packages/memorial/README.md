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

- **Markdown-First Briefs & Multiple Memorials per Session**: Open the cross-session Memorial inbox in the left sidebar or switch to the **Memorial** view (`conversation.view`) inside any session. A single session can hold multiple distinct memorials (switched via a compact session tab strip once 2+ briefs exist, with zero overhead for single-memorial sessions). Each revision renders clean Markdown (`body`) that seamlessly mixes inline local images (`![caption](path)` served via `GET /memorial/asset` with native `ImageLightbox` zoom), ```` ```chart ```` JSON specs (`hbar`, `bar`, `line`, `donut` SVG charts with source toggle), ```` ```mermaid ```` flowcharts, and sanitized ```` ```svg ```` diagrams, while preserving backwards compatibility with legacy structured briefs and attached plans, diffs, or canvas previews (up to 256 KiB via `/memorial/artifact`).
- **Local Visual Assets & Zero-Bloat Uploads**: Drag and drop files onto the document, paste images from the clipboard, or pick files from the `⋯` menu (`POST /memorial/upload`, up to 10 MiB per asset). Uploaded assets are stored in `<workspace>/.dsh/memorial-assets/` with zero base64 bloat in `storageDomain`, rendered in a compact empty-hidden Assets strip below the body (with lightbox preview, Markdown link copy, sidebar open, and remove), and pre-selected for optional cleanup when deleting the memorial.
- **Freehand Canvas Annotations & Floating Selection Capsule**: Annotate directly on top of the document and images using a Figma-like floating toolbar: freehand pen (`P`), box region (`R`), circle (`O`), arrow (`A`), pin note (`T`), or text selection (`V`), with three ink colors, undo (`Cmd/Ctrl+Z`), and layer visibility toggle. Highlighting text opens a centered DSH-native floating capsule (with top-edge auto-flip, caret, and `selectionchange` auto-dismiss) offering one-click **Annotate**, **Ask**, and **Copy**. Each mark automatically anchors to nearby text or image captions, opens a non-blocking inline popover for an optional note and intent tag (`fix`, `spec`, `evidence`, `question`), and never blocks reading or scrolling.
- **Silent Background Generation & Independent Model Settings**: Configure a dedicated DSH model, reasoning effort, and custom prompt in DSH native Settings (`settings.section`, persisted via `/memorial/settings`). Clicking **Generate**, **Update**, or **New Memorial** (`POST /memorial/generate`, supporting `memorialId` to revise an existing brief, `createNew: true` to add a new brief, and optional `focus` topic) always runs silently in the background via `ctx.llm.stream` with per-target cancellation—never posting prompt messages or replies into the original conversation (ACP sessions automatically match or fall back to a registered background LLM model).
- **One-Click Dispatch & Clickable Chat Jump-Back**: Reply from a single-line bottom composer with **Send Revision** (`revise`), **Ask Only** (`ask-only`), or optional Side Chat without confirmation modals; active sessions queue dispatches FIFO cleanly per session. Every dispatched message begins with a native clickable `ReferenceChip` (`[[memorial:<id>@v<ver>#<ids>|<title>]]`) in chat that jumps directly back to the exact memorial revision and highlights the referenced annotations. Unsent draft annotations across any memorial in the session are also injected automatically into the next manual turn via `agent/pre-step`.
- **Zero-Token Artifact Collection**: Gather existing `deliverables/presented` files and images, `openai_image` / `grok_image` generated images, `exit_plan_mode` plans, `workspace/changes` diffs, and `.dsh/canvases/` files from any session without re-running a model (`POST /memorial/collect`, updating a specific `memorialId` or creating a new brief via `createNew: true`).
- **Native & ACP Agent Tools**: Exposes the `memorial` authoring skill alongside `memorial_submit` (omit `memorialId` or pass `createNew: true` for a new brief; pass `memorialId` to publish a new revision) and `memorial_read` (`action: "current"` returns all memorials in the current session; `action: "list"` supports `sessionId`, `currentSessionOnly`, and `reviewStatus` filters). When paired with `dsh-acp-workbench`, both tools are bridged automatically to ACP CLI sessions via `dsh_mcp` (`server="memorial"`) with zero cross-plugin hard dependency.

## Storage

Stored on the Host in the `memorial` storage domain (`~/.dsh/storages`), bounded to 160 memorials, 6 revisions (up to 64 KiB Markdown body per revision), 16 sections, 40 evidence items, 24 attachments, and 80 annotations per memorial with periodic runtime pruning.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/memorial) for full details.
