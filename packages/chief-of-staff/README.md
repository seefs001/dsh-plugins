# dsh-chief-of-staff

Conversation-first Multi-Desk Chief of Staff orchestrator for DeepSeek Harness (DSH).

## Highlights

- **Multi-Desk isolation (`all` / `projects` / `standalone`)**: Run independent Chief of Staff desks (such as `default`, `new-api`, or `twitter`), each with exclusive project claims or a dedicated standalone workspace, custom `focusPrompt` and `skillsHint`, isolated `inbox.jsonl`, `dispatches.json`, and `desks/<deskId>/wiki/`.
- **Conversation-first cockpit**: Switch between desks directly from the conversation header pill, take over any chat with `/chief-of-staff` (`/cos`), or jump straight from Task Board to the owning project's desk.
- **Scoped right-panel radar**: Inside any active desk session, the native session panel switches to that desk's 4-group radar (`Needs Me`, `Running` + idle-started detection, `Ready / Retro`, `Due Routines & Wiki`).
- **Dual-track delegation & restart persistence**: Dispatch real project- or desk-scoped task sessions via `cos_dispatch` (with `dispatches.json` restart hydration, logical ownership handover across shifts, and host-enforced depth caps) while keeping research and retrospectives on ephemeral `dsh_agents` subagents.
- **Orca-inspired runtime guardrails**: Coordinator-only vs owner attention layering, two-phase `given()` inbox receipts, `NO_REPLY` quiet background protocol, 10-minute TTL `activeTurnMode` with host-enforced `tools/pre-execute` refusal, per-desk `paused` switch, and staggered nightly `[keep]`-protected Wiki tidy-up.

## Client support

In stock DSH 0.3.0-rc.4, open **Chief of Staff** in the sidebar or switch desks in the conversation header. Expand a turn trigger or context message to read desk notifications. Clients with sidebar sections also show desk shortcuts in the expanded sidebar. Clients with custom event notices can show links to related tasks and sessions in the notification.

## Install

Add `dsh-chief-of-staff` to your DSH profile alongside `dsh-task-board`.

Enable `dsh-artifacts` to submit decision briefs for owner review with `cos_artifact`. Pass `taskId` to link the submitted brief to a task. Use the returned `artifactId` in an `open_artifact` action or in `refs.artifactIds` on desk mail. Without `dsh-artifacts`, submission fails without writing a local draft. Other desk tools remain available.
