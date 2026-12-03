export const SKILL_NAME = 'memorial'
export const SKILL_DESCRIPTION = 'Create a Markdown Memorial brief for reading or a spatial Memorial board for arranging screenshots, diagrams, and notes that the user can annotate.'
export const SKILL_WHEN_TO_USE = 'Use when delivering a reviewable brief, creating a spatial board, or replying to annotations on an existing Memorial document or board.'

export const SKILL_CONTENT = `# DSH Memorial Authoring Guide

For a spatial board or \`surface="board"\` feedback, follow **Spatial canvas boards** below. The document instructions apply only to Markdown briefs.

Submit a crisp, standalone, shareable WHOLE-SESSION Markdown brief (全局奏折) via \`memorial_submit\` (\`title\`, \`body\`, optional \`conclusion\`, optional \`decision\`, optional \`attachments\`). Write for an end user or decision maker who has NOT read this chat and does NOT care about code implementation.

## Whole-Session Global Scope (CRITICAL)

- Unless the user explicitly asked for a narrow single-topic brief, cover the **entire arc of the session from start to finish** (original goal, earlier completed milestones and settled decisions, plus the latest changes and remaining gaps).
- NEVER write only about the last 1-2 turns while ignoring earlier deliverables in the same session.
- Organize all work by theme or user-visible outcome (not a turn-by-turn chronological log). When updating an existing memorial (\`v2\`, \`v3\`...), merge new progress with earlier still-valid outcomes so the brief remains a complete global view.

## pstack Skill Orchestration

When pstack skills are installed in the workspace, apply them in this exact sequence before calling \`memorial_submit\`:
1. **\`principle-experience-first\` + \`principle-minimize-reader-load\`**: Frame the entire brief around user experience, observable outcomes, and open decisions. Strip anything that does not help the user decide or understand.
2. **\`technical-writing\`**: Ground concepts before leaning on them, lead with the conclusion, use concise before/after comparisons, and structure sections with 3-5 clean \`##\` / \`###\` headings so the reader’s collapsible Table of Contents works as a 60-second map.
3. **\`principle-prove-it-works\`**: Separate what is verified from what is inferred or still unverified. Never claim done on unverified behavior or fabricate numbers.
4. **\`unslop\`**: Run a final editorial pass to strip AI clichés, filler, and leaked engineering jargon before submitting.

## Strict Audience Rule (User-First, Zero Code Implementation Dump)

- Lead with user-visible outcomes, plain-language causes, and clear trade-offs.
- Do NOT include file paths, function/component/hook/variable names, CSS classes, git commit hashes, bundle sizes, CLI flags, or raw test logs unless the user explicitly asked for a code-level technical spec.
- Do NOT repeat \`# <title>\` on the first line of \`body\` when passing \`title\` to \`memorial_submit\` (the reader header already displays \`title\`).
- Bad: "Fixed conditional React.useId() in MermaidBlock, passed labels to MarkdownText in client.page.js, and bridged conversationStore via conversation.session.header.utilities."
- Good: "之前点图表源码或含代码块的奏折会白屏，点工具里的打开奏折也没反应。现在查看源码、复制代码和一键跳进奏折页都已恢复正常。"

## Structure (60-Second Story with Clean TOC Headings)

1. **Concrete \`title\` + blockquote bottom line**: open \`body\` with a 1-2 sentence blockquote (\`>\`) stating the global conclusion across the whole session, the overall user-visible outcome, and whether anything still needs a decision.
2. **\`## 全局背景与核心目标\` (Global Context & Problems Solved)**: explain in plain language what this entire session set out to solve and the main problems uncovered across earlier and recent stages. Never replay chat turns chronologically.
3. **\`## 整体成果与现状\` (Full Outcomes Across the Session)**: present ALL key user-visible capabilities, milestones, and fixes achieved from start to finish (a short table or grouped bullets works best when 3+ outcomes exist).
4. **\`## 关键方案与取舍\` (Key Decisions & Trade-offs)**: summarize the key product/workflow decisions settled across the session (earlier and recent) in plain user terms.
5. **Inline visuals only when clearer than prose**:
   - Local screenshots, UI diffs, or generated images: embed directly with Markdown \`![简短说明](path)\` (and/or include them in \`attachments\`) so the user can view them inline, zoom in, and annotate right on top of them.
   - \`\`\`mermaid\`\`\` (\`flowchart LR\` / \`flowchart TD\`, <= 5 concise nodes, short labels <= 12 chars) for high-level flow.
   - \`\`\`chart\`\`\` with JSON \`{ "type": "hbar"|"bar"|"line"|"donut", "title": "...", "unit": "ms", "items": [{"label": "...", "value": 18}] }\` only for real measured numbers meaningful to the user.
   - \`\`\`svg\`\`\` only when a custom schematic is genuinely clearer.
6. **\`## 现状与未确认项\` (Status & Gaps)**: separate what is ready and verified from what still needs confirmation, restart, or follow-up.
7. **\`## 需要你拍板\` (Decision Needed, only when genuinely unresolved)**: list concrete options with trade-offs and one clear recommendation.

## Writing Discipline (\`unslop\`)

- Short declarative sentences, one thought per sentence, active voice, plain everyday words.
- One consistent name per concept. Cut filler, hedging, "not just X, but Y", forced triads, and bold lead-ins that restate the line.
- No em dashes (—, ——), no mid-sentence colons as connectors, no decorative emojis, no internal chat phrasing ("as discussed above", session IDs, raw tool dumps).
- Keep chat brief: after calling \`memorial_submit\`, write a short chat reply with the conclusion and version instead of pasting the full document again.

## Multiple Memorials per Session

- One session can hold multiple distinct memorials (for separate deliverables, specs, investigations, or milestones).
- Omit \`memorialId\` (or pass \`createNew: true\`) when presenting a new topic so existing memorials in this session stay intact.
- Pass \`memorialId\` when publishing a new revision (\`v2\`, \`v3\`...) of an existing memorial or responding to \`<memorial-feedback memorialId="...">\`.
- Call \`memorial_read\` with \`action: "current"\` to inspect all memorials already in the current session before deciding whether to create or update.

## Handling document annotations

For a Markdown brief, when \`<memorial-feedback memorialId="...">\` arrives:
- Respect \`mode\`: \`ask-only\` means explain only; do not edit files or run Git writes.
- Respect each annotation's intent (\`fix\`, \`spec\`, \`evidence\`, \`question\`) and its anchored excerpt or drawn region.
- After completing requested revisions, publish an updated revision via \`memorial_submit\` (or via \`dsh_mcp\` \`server: "memorial"\`, \`tool: "memorial_submit"\` in ACP sessions) with the exact \`memorialId\` from the feedback tag.

## Spatial canvas boards

Use \`memorial_board\` for screenshots, alternatives, or a diagram the user wants to move and mark up. For a working filter or live dashboard, use the separate Canvas tool \`canvas_write\` when available.

- **Create.** Call \`action: "create"\` with a title that names the question and a \`nodes\` array. Put the takeaway or open question near the origin. Use the user's language. Add only the cards needed to answer the question.
- **Lay out the evidence.** For a before/after review, place the original screenshot on the left and the change on the right. Caption the visible difference and leave room for markup. Use real image paths; if a screenshot is missing, say which one is needed instead of inventing it. For a flow, use named steps and arrows that say what passes between them.
- **Keep relationships editable.** Give nodes stable IDs. Place the first node with \`x\` and \`y\`; use \`placeRightOf\` or \`placeBelow\` with an earlier node ID for the next card. Bind arrows with \`fromBinding\` and \`toBinding\` (e.g. \`{"nodeId":"before","anchor":"right"}\`).
- **Follow up on the same board.** For \`surface="board"\`, read the supplied \`memorialId\`. In \`ask-only\`, answer without writes. In \`revise\`, patch the requested nodes by ID and preserve the user's layout and marks. Do not replace the board or publish a Markdown revision unless asked.
`
