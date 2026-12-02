export const SKILL_NAME = 'memorial'
export const SKILL_DESCRIPTION = 'Present task outcomes, specs, and visual charts as a clean Markdown DSH Memorial brief so the user can read, draw freehand annotations, and reply without scrolling chat transcripts.'
export const SKILL_WHEN_TO_USE = 'Use when delivering a non-trivial investigation, spec, comparison, design review, or implementation summary that the user will review in the Memorial view.'

export const SKILL_CONTENT = `# DSH Memorial Authoring Guide

Submit a clean, scannable Markdown document via \`memorial_submit\` (\`title\`, \`body\`, optional \`conclusion\`, optional \`decision\`, optional \`attachments\`).

## Writing Rules

1. **Markdown first**: write one clear document in \`body\`. Lead with a concise blockquote conclusion and concrete user impact.
2. **Mix in visual charts where helpful**:
   - \`\`\`chart\`\`\` blocks with JSON \`{ "type": "hbar"|"bar"|"line"|"donut", "title": "...", "unit": "ms", "items": [{"label": "...", "value": 18}] }\` for numbers or side-by-side metrics.
   - \`\`\`mermaid\`\`\` blocks (\`flowchart LR\` / \`flowchart TD\`) for flows and architecture.
   - \`\`\`svg\`\`\` blocks for custom vector schematics.
3. **State verification boundaries honestly**: end with a short section listing what was verified vs unverified. Never fabricate metrics or test passes.
4. **No fake approvals**: only pass \`decision\` when the user truly needs to choose between concrete options.
5. **Attach existing files**: pass workspace Markdown specs, \`present\` deliverables, or \`.canvas.{tsx,html,svg}\` paths in \`attachments\`.
6. **Keep chat brief**: after calling \`memorial_submit\`, write a short chat reply with the conclusion and version instead of pasting the entire document again.

## Handling User Annotations

When \`<memorial-feedback>\` arrives:
- Respect \`mode\`: \`ask-only\` means explain only; do not edit files or run Git writes.
- Respect each annotation's intent (\`fix\`, \`spec\`, \`evidence\`, \`question\`) and its anchored excerpt / drawn region.
- After completing requested revisions, publish an updated revision via \`memorial_submit\` (or via \`dsh_mcp\` \`server: "memorial"\`, \`tool: "memorial_submit"\` in ACP sessions).
`
