export const SKILL_NAME = 'memorial'
export const SKILL_DESCRIPTION = 'Create a Markdown Memorial brief for reading or a spatial Memorial board for arranging screenshots, diagrams, and notes that the user can annotate.'
export const SKILL_WHEN_TO_USE = 'Use when delivering a reviewable brief, creating a spatial board, or replying to annotations on an existing Memorial document or board.'

export const SKILL_CONTENT = `# DSH Memorial Authoring Guide

For a spatial board or \`surface="board"\` feedback, follow **Spatial canvas boards** below. The document instructions apply only to Markdown briefs.

Deliver a crisp, standalone, shareable WHOLE-SESSION Markdown brief (全局奏折) by editing DSH-FS files directly under \`~/.dsh/fs/memorials/\` (or via \`memorial_submit\` when enabled). Write for an end user or decision maker who has NOT read this chat and does NOT care about code implementation.

## Storage & Delivery (DSH-FS + Tool Compatibility)

Memorials live in the Host-global inbox at \`~/.dsh/fs/memorials/\` (supports sessions with or without a Git workspace):

- **Read schema first**: inspect \`~/.dsh/fs/memorials/_SCHEMA.md\` once before your first write.
- **Inspect existing state**: read \`~/.dsh/fs/memorials/_index.yaml\`, \`<memId>/brief.md\`, \`<memId>/annotations.jsonl\` (read-only), \`<memId>/decision.json\` (read-only), and \`<memId>/revisions/v<N>.md\` (read-only). When enabled, \`memorial_read\` (\`action: "current" | "list" | "get"\`) returns the same dual-synced state.
- **Create a new brief**: write \`~/.dsh/fs/memorials/new-<slug>/brief.md\` with YAML frontmatter (omit \`rev\`, \`id\`, \`version\`) and Markdown body. The host allocates a canonical \`<memId>\`, sets \`rev: 1\` and \`version: 1\`, returns \`DSH_FS_COMMIT\` synchronously (or appends \`_created.jsonl\` for external CLIs), and never requires guessing IDs. Alternatively call \`memorial_submit\` without \`memorialId\` (or with \`createNew: true\`).
- **Update an existing brief**: edit \`~/.dsh/fs/memorials/<memId>/brief.md\` in place and keep \`rev\` unchanged. On accept, the host increments \`rev\` and \`version\`, archives \`revisions/v<N>.md\`, and resolves any IDs listed in \`addressedAnnotationIds\`. Alternatively call \`memorial_submit\` with \`memorialId\` (or via \`dsh_mcp\` \`server: "memorial"\`, \`tool: "memorial_submit"\` in ACP sessions).
- **Read-only files**: never edit \`_SCHEMA.md\`, \`annotations.jsonl\`, \`decision.json\`, \`revisions/*\`, \`_created.jsonl\`, \`*.error.json\`, \`*.conflict.md\`, or \`~/.dsh/ro/config/memorial.yaml\`.
- **Frozen memorials (read-only)**: when \`brief.md\` frontmatter or \`decision.json\` has \`frozen: true\`, that version is approved and locked by the human. Never edit a frozen \`brief.md\` or \`board.json\` (or set \`frozen\` in frontmatter); create a new derived \`new-<slug>/brief.md\` instead, or wait for the human to unfreeze it in the Web UI.

## Whole-Session Global Scope (CRITICAL)

- Unless the user explicitly asked for a narrow single-topic brief, cover the **entire arc of the session from start to finish** (original goal, earlier completed milestones and settled decisions, plus the latest changes and remaining gaps).
- NEVER write only about the last 1-2 turns while ignoring earlier deliverables in the same session.
- Organize all work by theme or user-visible outcome (not a turn-by-turn chronological log). When updating an existing memorial (\`v2\`, \`v3\`...), merge new progress with earlier still-valid outcomes so the brief remains a complete global view.

## pstack Skill Orchestration

When pstack skills are installed in the workspace, apply them in this exact sequence before writing \`brief.md\` or calling \`memorial_submit\`:
1. **\`principle-experience-first\` + \`principle-minimize-reader-load\`**: Frame the entire brief around user experience, observable outcomes, and open decisions. Strip anything that does not help the user decide or understand.
2. **\`technical-writing\`**: Ground concepts before leaning on them, lead with the conclusion, use concise before/after comparisons, and structure sections with 3-5 clean \`##\` / \`###\` headings so the reader’s collapsible Table of Contents works as a 60-second map.
3. **\`principle-prove-it-works\`**: Separate what is verified from what is inferred or still unverified. Never claim done on unverified behavior or fabricate numbers.
4. **\`unslop\`**: Run a final editorial pass to strip AI clichés, filler, and leaked engineering jargon before publishing.

## Strict Audience Rule (User-First, Zero Code Implementation Dump)

- Lead with user-visible outcomes, plain-language causes, and clear trade-offs.
- Do NOT include file paths, function/component/hook/variable names, CSS classes, git commit hashes, bundle sizes, CLI flags, or raw test logs unless the user explicitly asked for a code-level technical spec.
- Do NOT repeat \`# <title>\` on the first line of the Markdown body when \`title\` is set in frontmatter or \`memorial_submit\` (the reader header already displays \`title\`).
- Bad: "Fixed conditional React.useId() in MermaidBlock, passed labels to MarkdownText in client.page.js, and bridged conversationStore via conversation.session.header.utilities."
- Good: "之前点图表源码或含代码块的奏折会白屏，点工具里的打开奏折也没反应。现在查看源码、复制代码和一键跳进奏折页都已恢复正常。"

## Structure (60-Second Story with Clean TOC Headings)

1. **Concrete \`title\` + blockquote bottom line**: open the body with a 1-2 sentence blockquote (\`>\`) stating the global conclusion across the whole session, the overall user-visible outcome, and whether anything still needs a decision.
2. **\`## 全局背景与核心目标\` (Global Context & Problems Solved)**: explain in plain language what this entire session set out to solve and the main problems uncovered across earlier and recent stages. Never replay chat turns chronologically.
3. **\`## 整体成果与现状\` (Full Outcomes Across the Session)**: present ALL key user-visible capabilities, milestones, and fixes achieved from start to finish (a short table or grouped bullets works best when 3+ outcomes exist).
4. **\`## 关键方案与取舍\` (Key Decisions & Trade-offs)**: summarize the key product/workflow decisions settled across the session (earlier and recent) in plain user terms.
5. **Inline visuals only when clearer than prose**:
   - Local screenshots, UI diffs, or generated images: embed directly with Markdown \`![简短说明](path)\` (and/or include them in \`attachments\`) so the user can view them inline, zoom in, and annotate right on top of them.
   - \`\`\`mermaid\`\`\` (\`flowchart LR\` / \`flowchart TD\`, <= 5 concise nodes, short labels <= 12 chars) for high-level flow.
   - \`\`\`chart\`\`\` with JSON \`{ "type": "hbar"|"bar"|"line"|"donut", "title": "...", "unit": "ms", "items": [{"label": "...", "value": 18}] }\` only for real measured numbers meaningful to the user.
   - \`\`\`svg\`\`\` only when a custom schematic is genuinely clearer.
6. **\`## 现状与未确认项\` (Status & Gaps)**: for implementation or delivery briefs, separate verified evidence from unverified items, and include an \`## As-built · Deviations from Plan\` section whenever the actual implementation diverged from the original plan.
7. **\`## 需要你拍板\` (Decision Needed, only when genuinely unresolved)**: for design or RFC proposals requiring human choices, compress open trade-offs into at most 3 single-select \`decisions\` blocks (\`multiSelect: false\`) with concrete pros/cons per option and one \`recommended: true\` per question.

## Writing Discipline (\`unslop\`)

- Short declarative sentences, one thought per sentence, active voice, plain everyday words.
- One consistent name per concept. Cut filler, hedging, "not just X, but Y", forced triads, and bold lead-ins that restate the line.
- No em dashes (—, ——), no mid-sentence colons as connectors, no decorative emojis, no internal chat phrasing ("as discussed above", session IDs, raw tool dumps).
- Keep chat brief: after publishing \`brief.md\` or calling \`memorial_submit\`, write a short chat reply with the conclusion and version instead of pasting the full document again.

## Multiple Memorials per Session

- One session can hold multiple distinct memorials (for separate deliverables, specs, investigations, or milestones).
- Create a new \`new-<slug>/brief.md\` (or omit \`memorialId\` / pass \`createNew: true\` in \`memorial_submit\`) when presenting a new topic or deriving from a \`frozen: true\` memorial so existing memorials stay intact.
- Edit the exact \`<memId>/brief.md\` (or pass \`memorialId\` to \`memorial_submit\`) when publishing a new revision (\`v2\`, \`v3\`...) of an existing memorial or responding to \`<memorial-feedback memorialId="...">\`.
- Inspect \`~/.dsh/fs/memorials/_index.yaml\` and matching \`<memId>/brief.md\` files (or call \`memorial_read\` with \`action: "current"\`) before deciding whether to create or update.

## Handling document annotations

For a Markdown brief, when \`<memorial-feedback memorialId="...">\` arrives:
- Respect \`mode\`: \`ask-only\` means explain only; do not edit files or run Git writes.
- When feedback references \`annotationsPath\` / \`decisionPath\`, read \`<memId>/annotations.jsonl\` and \`<memId>/decision.json\` for the full anchored excerpts, image regions, notes, and user picks.
- Respect each annotation's intent (\`fix\`, \`spec\`, \`evidence\`, \`question\`) and its anchored excerpt or drawn region.
- After completing requested revisions, update \`~/.dsh/fs/memorials/<memId>/brief.md\` in place (keeping \`rev\` intact and listing only resolved annotation IDs in \`addressedAnnotationIds\`) or publish via \`memorial_submit\` (or via \`dsh_mcp\` \`server: "memorial"\`, \`tool: "memorial_submit"\` in ACP sessions) with the exact \`memorialId\`.

## Spatial canvas boards

Use a Memorial spatial board (\`~/.dsh/fs/memorials/<memId>/board.json\` or \`memorial_board\`) for screenshots, alternatives, or a diagram the user wants to move and mark up. For a working filter or live dashboard, author a \`.dsh/canvases/<slug>.canvas.tsx\` file (or use \`canvas_write\` when available).

- **Create.** Write \`new-<slug>/brief.md\` with \`kind: board\` then populate \`<memId>/board.json\` (\`dsh-board/v1\`, max 240 nodes / 384 KiB), or call \`memorial_board\` with \`action: "create"\`, a title that names the question, and a \`nodes\` array. Put the takeaway or open question near the origin. Use the user's language. Add only the cards needed to answer the question.
- **Lay out the evidence.** For a before/after review, place the original screenshot on the left and the change on the right. Caption the visible difference and leave room for markup. Use real image paths; if a screenshot is missing, say which one is needed instead of inventing it. For a flow, use named steps and arrows that say what passes between them.
- **Keep relationships editable.** Give nodes stable IDs. Place the first node with \`x\` and \`y\`; use \`placeRightOf\` or \`placeBelow\` with an earlier node ID when calling \`memorial_board\`. Bind arrows with \`fromBinding\` and \`toBinding\` (e.g. \`{"nodeId":"before","anchor":"right"}\`).
- **Follow up on the same board.** For \`surface="board"\`, inspect \`<memId>/board.json\` (or call \`memorial_board\` \`action: "read"\`) for the supplied \`memorialId\`. In \`ask-only\`, answer without writes. In \`revise\`, update only the requested nodes by stable \`id\` in \`<memId>/board.json\` (keeping \`updatedAt\` intact) or call \`memorial_board\` \`action: "patch"\`, preserving the user's layout and marks. Do not replace the whole board or publish a Markdown revision unless asked.
- **Inline chat card.** After creating or updating a spatial board, you may optionally surface an interactive overview card in chat using a short \`board-card\` fence (add \`frameless: true\` to embed the spatial mini-map without the card header):
\`\`\`board-card
id: <memorialId>
title: Optional title
summary: Optional one-line takeaway
\`\`\`
`
