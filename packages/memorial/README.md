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

- **Reading-First Layout & Multiple Memorials per Session**: Open the cross-session Memorial inbox in the left sidebar or switch to the **Memorial** view (`conversation.view`) inside any session. A single session can hold multiple distinct memorials—switched via a parent tab strip placed above the document topbar in Conversation view (or a compact sibling switcher menu inside the Inbox reader) once 2+ briefs exist. Idle runtime status is hidden and reading width presets live in the `⋯` menu (with edge drag rails on the page). Each revision renders clean Markdown (`body`) mixing inline local images (`![caption](path)` served via `GET /memorial/asset` with native `ImageLightbox` zoom), ```` ```chart ```` JSON specs (`hbar`, `bar`, `line`, `donut` SVG charts with source toggle), ```` ```mermaid ```` flowcharts, and sanitized ```` ```svg ```` diagrams, while preserving backwards compatibility with legacy structured briefs and attached plans, diffs, or canvas previews (up to 256 KiB via `/memorial/artifact`).
- **Inbox Review Pipeline, Direct Manipulation & Context Menus**: Sending revision feedback transitions a memorial into an **Awaiting revision** state (clearing the sidebar badge and actionable Pending/Decision filters until `v+1` arrives or the user reopens it). The Inbox sidebar shows actionable counts on filter tabs, keeps filter and selection in sync, supports toggling **Group by session**, pinning memorials to the top, auto-advances on **Mark Reviewed**, and supports keyboard navigation (`J`/`K` or `↑`/`↓` to navigate, `E` to toggle reviewed). Drag cards in the Inbox list (or tabs in the Conversation multi-memorial strip) to reorder—syncing pin state across the pinned boundary—drop any Inbox card onto the top status bar to switch between Unread, Decision, and Reviewed in one gesture, or drop local images/files directly onto a card to attach them. Right-click any Inbox card, session group header (including bulk **Mark all in session reviewed**), Conversation switcher tab, or visual asset card for DSH-native context menus, and double-click a memorial heading (or choose **Rename…**) to rename inline.
- **Local Visual Assets & Zero-Bloat Uploads**: Drag and drop files onto the document, paste images from the clipboard, or pick files from the `⋯` menu (`POST /memorial/upload`, up to 10 MiB per asset). Uploaded assets are stored in `<workspace>/.dsh/memorial-assets/` with zero base64 bloat in `storageDomain`, rendered in a compact empty-hidden Assets strip below the body (with lightbox preview, Markdown link copy, sidebar open, and remove), and pre-selected for optional cleanup when deleting the memorial.
- **On-Demand Canvas Annotations, Margin Notes & Multimodal Image Anchoring**: The floating drawing toolbar starts collapsed so reading stays uncluttered; toggle it from the **Annotate** button in the topbar, press a drawing shortcut (`P`/`R`/`O`/`A`/`T`/`E`), or select/create any mark to expand freehand pen (`P`), box (`R`), circle (`O`), arrow (`A`), pin (`T`), eraser (`E`), text selection (`V`), three ink colors, undo (`Cmd/Ctrl+Z`), and layer visibility toggle. Highlighting text opens a centered DSH-native floating capsule (with top-edge auto-flip, caret, and `selectionchange` auto-dismiss) offering one-click **Annotate**, **Ask**, and **Copy**. Text annotations render as non-obscuring colored underlines; written notes stay visible as freely draggable floating cards (auto-parked in empty right margin on wide panes with zero document squeezing, connected by dashed leader lines, double-click or click reset to snap back, or listed below the body on narrow mobile screens). Marks drawn on inline or asset images automatically capture the image file path, normalized sub-region (`x/y` percentages), and 9-grid quadrant (`imageAnchor`), and dispatching feedback composites up to 3 annotated image snapshots (with drawn shapes and `Z#` badges) directly onto multimodal prompt blocks—falling back cleanly to text-only if the target model or ACP provider does not accept image input.
- **Silent Background Generation, Unified New Memorial Dialog & Model Settings**: Configure a dedicated DSH model, reasoning effort, and custom prompt in DSH native Settings (`settings.section`, persisted via `/memorial/settings`). Creating another brief opens a unified **New Memorial** dialog with an auto-focused optional topic input (`focus`), collapsible model/prompt overrides, and one-click **Collect Artifacts**. Background generation (`POST /memorial/generate`) runs silently via `ctx.llm.stream` with per-target cancellation—never posting prompt messages or replies into the original conversation (ACP sessions automatically match or fall back to a registered background LLM model).
- **One-Click Dispatch & Clickable Chat Jump-Back**: In Inbox view, reply from a single-line bottom composer with **Send Revision** (`revise`), **Ask Only** (`ask-only`), or optional Side Chat; in Conversation view, a dedicated feedback bar appears directly below the topbar whenever draft annotations or picked decisions are pending (independent of drawing toolbar state). Active sessions queue dispatches FIFO cleanly per session. Every dispatched message begins with a native clickable `ReferenceChip` (`[[memorial:<id>@v<ver>#<ids>|<title>]]`) in chat that jumps directly back to the exact memorial revision and highlights the referenced annotations. Unsent draft annotations across any memorial in the session are also injected automatically into the next manual turn via `agent/pre-step`.
- **Zero-Token Artifact Collection**: Gather existing `deliverables/presented` files and images, `openai_image` / `grok_image` generated images, `exit_plan_mode` plans, `workspace/changes` diffs, and `.dsh/canvases/` files from any session without re-running a model (`POST /memorial/collect`, updating a specific `memorialId` or creating a new brief via `createNew: true`).
- **Native & ACP Agent Tools**: Exposes the `memorial` authoring skill alongside `memorial_submit` (omit `memorialId` or pass `createNew: true` for a new brief; pass `memorialId` to publish a new revision) and `memorial_read` (`action: "current"` returns all memorials in the current session; `action: "list"` supports `sessionId`, `currentSessionOnly`, and `reviewStatus` filters). When paired with `dsh-acp-workbench`, both tools are bridged automatically to ACP CLI sessions via `dsh_mcp` (`server="memorial"`) with zero cross-plugin hard dependency.

## Storage

Stored on the Host in the `memorial` storage domain (`~/.dsh/storages`), bounded to 160 memorials, 6 revisions (up to 64 KiB Markdown body per revision), 16 sections, 40 evidence items, 24 attachments, and 80 annotations per memorial with periodic runtime pruning.

See the [Chinese documentation](https://seefs001.github.io/dsh-plugins/docs/plugins/memorial) for full details.
