export const SKILL_NAME = 'memorial'
export const SKILL_DESCRIPTION = 'Present task outcomes, specs, comparisons, and verification boundaries as a structured DSH Memorial brief so the user can review, annotate, and approve without reading chat transcripts.'
export const SKILL_WHEN_TO_USE = 'Use when delivering a non-trivial investigation, spec, comparison, design review, or implementation summary that the user will review in the Memorial inbox or Memorial session view.'

export const SKILL_CONTENT = `# DSH Memorial Authoring Guide

Submit results via \`memorial_submit\` so the user can inspect the outcome in 30 seconds without scrolling chat history.

## First-Screen Rules

1. **Conclusion first**: state the conclusion and its concrete user impact in plain, short sentences.
2. **State boundaries honestly**: fill \`summary.unverified\` with every untested surface or open gap. Never claim "all green" when something was not run.
3. **No fake approvals**: leave \`summary.decisionPrompt\` empty and omit \`decision\` sections when no human choice is needed.
4. **Separate truth from claims**: tag each item in \`evidence\` honestly:
   - \`verified\`: independently run or checked in this session (include command, target, or file line in \`detail\`).
   - \`observed\`: directly read from source, log, or output.
   - \`reported\`: stated by a subagent or external source without independent re-check.
   - \`unverified\`: not tested or missing sample.
   - \`inconclusive\`: conflicting or insufficient evidence.
   - \`stale\`: verified against an older commit or build.
5. **Four structured section types only**:
   - \`markdown\`: focused spec or readable explanation.
   - \`comparison\`: options compared along shared dimensions (write "Unverified" in missing cells instead of inventing scores).
   - \`evidence-list\`: curated evidence and verification gaps.
   - \`decision\`: concrete choices requiring user sign-off.
6. **Attach existing artifacts instead of duplicating them**: pass workspace Markdown specs, \`present\` files, or \`.canvas.{tsx,html,svg}\` paths in \`attachments\`.
7. **Keep chat brief**: after calling \`memorial_submit\`, write a short chat reply with the one-line conclusion, memorial version, and verification boundary instead of pasting the full report again.

## Handling User Annotations

When \`<memorial-feedback>\` arrives:
- Respect the \`mode\` (\`ask-only\` means explain only, do not edit files or run Git writes).
- Respect each annotation's intent tag: \`fix\` (repair under existing requirement), \`spec\` (change requirement), \`evidence\` (add proof only), \`question\` (answer without editing).
- After completing requested revisions, call \`memorial_submit\` again to publish the next version without silently dropping unresolved gaps.
`
