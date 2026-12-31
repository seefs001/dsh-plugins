# dsh-chief-of-staff

Conversation-first Multi-Desk Chief of Staff orchestrator for DeepSeek Harness (DSH).

## Highlights

- **Multi-Desk isolation (`all` / `projects` / `standalone`)**: Run independent Chief of Staff desks (such as `default`, `new-api`, or `twitter`), each with exclusive project claims or a dedicated standalone workspace, custom `focusPrompt` and `skillsHint`, isolated `inbox.jsonl`, `dispatches.json`, and `desks/<deskId>/wiki/`.
- **Conversation-first cockpit**: Switch between desks directly from the conversation header pill, take over any chat with `/chief-of-staff` (`/cos`), or jump straight from Task Board to the owning project's desk.
- **Scoped right-panel radar**: Inside any active desk session, the native session panel switches to that desk's 4-group radar (`Needs Me`, `Running` + idle-started detection, `Ready / Retro`, `Due Routines & Wiki`).
- **Dual-track delegation & restart persistence**: Dispatch real project- or desk-scoped task sessions via `cos_dispatch` (with `dispatches.json` restart hydration, logical ownership handover across shifts, and host-enforced depth caps) while keeping research and retrospectives on ephemeral `dsh_agents` subagents.
- **Completion notifications**: Desk Settings → “Notify the desk when workers finish” sets `dispatchDefaults.watch` (default `notify`). Override it with `watch: "inbox"` or `"notify"` on `cos_dispatch`, a dispatch card, or a `run_routine` card with `autoStart: true`. Otherwise a routine only creates a task. Under the standard wake policy, independent watched workers can each trigger one read-only relay; nearby finishes are grouped. Paused and passive-only desks do not wake. A relay may answer `NO_REPLY` when no decision is needed.
- **Orca-inspired runtime guardrails**: Coordinator-only vs owner attention layering, two-phase `given()` inbox receipts, `NO_REPLY` quiet background protocol, 10-minute TTL `activeTurnMode` with host-enforced `tools/pre-execute` refusal, per-desk `paused` switch, and staggered nightly `[keep]`-protected Wiki tidy-up.
- **Unified typed `Needs You` queue & JIT grants**: Surfaces typed `grant_request` (with explicit unlock scope and 1-click approve/reject), `decision` (with recommended option pick and inline reply), `pr_action` (projected from read-only `~/.dsh/ro/github/` when `dsh-github-panel` is active), and `fyi` items with persistent snooze (`1h` / `4h` / `tomorrow_9am` / `24h`) and dismiss in both the Desk Radar panel and `/chief-of-staff/needs-you`.
- **Conversational event subscriptions & Listening pill**: Use `cos_subscribe` (or Settings -> Event Subscriptions) to watch `github_pr`, `github_ci`, `github_issue`, inbound `webhook` (token-authenticated), `router_event`, or `paseo_trigger`. Agent-proposed subscriptions require owner approval in `Needs You` before activating; active event listeners appear in a clickable **Listening** pill above the chat composer (scheduled routines remain managed in the Chief of Staff page).
- **Auto-mounted shared worker context**: Every dispatched worker automatically receives a `[Desk shared context]` pointer block referencing read-only `wiki/` and a writable `worker-notes/` drop path; recent sibling worker notes are inherited immediately and synthesized during Wiki tidy-up (`cos_wiki` `notes` / `synthesize_notes`).
- **Hybrid execution targets & Adopt into Desk**: Configure `executionTarget` (`local_worktree`, `local_direct`, `compute_cloud`, `herdr_ssh`) on desk defaults or per dispatch (discovering active `dsh-compute` exec hosts and `dsh-herdr` SSH machines dynamically with graceful local fallback), and adopt any existing standalone conversation into a desk via the conversation header **Adopt** menu, `cos_adopt_session`, or `POST /chief-of-staff/adopt`.
- **Non-interruptive read-only peer consult side chats**: `cos_desk_send` with `kind: "consult"` runs an isolated read-only side chat (host-blocked via `tools/pre-execute` from writes, mutations, dispatches, owner questions, and sensitive credential paths) framed as untrusted peer input, returning the reply to the sender without interrupting the target desk's main chat.
- **Fleet overview & desk templates**: Inspect all desks at once in the **Fleet** tab (Grid/List toggle), create desks from built-in or exported custom templates, and allow any session to propose a new specialized desk via `cos_propose_desk` (gated by a `Needs You` approval card).

## Client support

In stock DSH 0.3.0-rc.4, open **Chief of Staff** in the sidebar or switch desks in the conversation header. Expand a turn trigger or context message to read desk notifications. Clients with sidebar sections also show desk shortcuts in the expanded sidebar. Clients with custom event notices can show links to related tasks and sessions in the notification.

Optional plugin integrations degrade cleanly when absent: `dsh-artifacts` enables Foldwork decision brief submission; `dsh-github-panel` enables live `pr_action` cards and `github_*` subscription polling from `~/.dsh/ro/github/`; `dsh-compute` and `dsh-herdr` unlock `compute_cloud` and `herdr_ssh` execution targets (falling back to local worktree/workspace with a warning when no remote host is active).

## Install

Add `dsh-chief-of-staff` to your DSH profile alongside `dsh-task-board`.

Enable `dsh-artifacts` to submit decision briefs for owner review with `cos_artifact`. Pass `taskId` to link the submitted brief to a task. Use the returned `artifactId` in an `open_artifact` action or in `refs.artifactIds` on desk mail. Without `dsh-artifacts`, submission fails without writing a local draft. Other desk tools remain available.
