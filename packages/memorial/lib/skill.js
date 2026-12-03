export const SKILL_NAME = 'memorial'
export const SKILL_DESCRIPTION = 'Present task outcomes, specs, and visual charts as a clean Markdown DSH Memorial brief so the user can read, draw freehand annotations, and reply without scrolling chat transcripts.'
export const SKILL_WHEN_TO_USE = 'Use when delivering a non-trivial investigation, spec, comparison, design review, or implementation summary that the user will review in the Memorial view.'

export const SKILL_CONTENT = `# DSH Memorial Authoring Guide

Submit a crisp, standalone, shareable Markdown brief via \`memorial_submit\` (\`title\`, \`body\`, optional \`conclusion\`, optional \`decision\`, optional \`attachments\`). Write for an end user or decision maker who has NOT read this chat and does NOT care about code implementation.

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

1. **Concrete \`title\` + blockquote bottom line**: open \`body\` with a 1-2 sentence blockquote (\`>\`) stating the conclusion, what changed for the user, and whether anything still needs a decision.
2. **\`## 前因与问题\` (Why & What Went Wrong)**: explain in plain language why this came up and what felt broken or frustrating. Never replay chat turns chronologically.
3. **\`## 现在如何\` (What Changed)**: describe the new user experience clearly (a short before/after table works best when 3+ behaviors changed).
4. **\`## 方案与取舍\` (Key Trade-offs)**: explain why this direction won over alternatives in user/product terms.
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

## Handling User Annotations

When \`<memorial-feedback memorialId="...">\` arrives:
- Respect \`mode\`: \`ask-only\` means explain only; do not edit files or run Git writes.
- Respect each annotation's intent (\`fix\`, \`spec\`, \`evidence\`, \`question\`) and its anchored excerpt or drawn region.
- After completing requested revisions, publish an updated revision via \`memorial_submit\` (or via \`dsh_mcp\` \`server: "memorial"\`, \`tool: "memorial_submit"\` in ACP sessions) with the exact \`memorialId\` from the feedback tag.
`
