-------------------------- MODULE TaskBoardRuntime --------------------------
(*
 * Sync commit: eb046fa
 * Code-grounded model of createRuntimeTracker in
 * packages/task-board/lib/runtime.js and shared session-lifecycle bus in
 * packages/task-board/lib/session-lifecycle.js (dsh-plugins.session-lifecycle.v1).
 *
 * Models one session during a single agent turn under concurrent:
 * - approval/request (overlay attention + microtask / abort / sync-throw cleanup)
 * - agent/error
 * - session/event (turn/end: normal, subagent-deferred, abnormal error)
 * - deferForSubagents (waitForTreeWork resolve / reject)
 * - agent/disposed
 *)

VARIABLES
  agentState,        \* "running" | "idle" | "disposed" (live agent status)
  entry,             \* "running" | "idle" | "ready" | "error" (entries.get(sid))
  attnPending,       \* "none" | "active" | "settled" (attention.has(sid))
  waitSub,           \* "none" | "waiting" | "done" (waitingSubagents.has(sid))
  pendingReady,      \* BOOLEAN: pendingReady.has(sid)
  turnOutcome,       \* "active" | "completed" | "errored" | "disposed" (host ground truth)
  readyNotified,     \* BOOLEAN: onTurnReady(sid) fired
  errorNotified,     \* BOOLEAN: onTurnAttention(sid, 'error') fired
  turnEndEmitted,    \* BOOLEAN: turn/end event already delivered for this turn
  agentErrorEmitted  \* BOOLEAN: agent/error event already delivered for this turn

vars == <<agentState, entry, attnPending, waitSub, pendingReady, turnOutcome, readyNotified, errorNotified, turnEndEmitted, agentErrorEmitted>>

\* Exact mirror of snapshotFor([sid]) in runtime.js
Snapshot ==
  IF attnPending = "active" THEN "approval"
  ELSE IF agentState = "running" \/ waitSub = "waiting" THEN "running"
  ELSE IF entry = "running" THEN "idle"
  ELSE entry

Init ==
  /\ agentState = "running"
  /\ entry = "running"
  /\ attnPending = "none"
  /\ waitSub = "none"
  /\ pendingReady = FALSE
  /\ turnOutcome = "active"
  /\ readyNotified = FALSE
  /\ errorNotified = FALSE
  /\ turnEndEmitted = FALSE
  /\ agentErrorEmitted = FALSE

\* approval/request synchronously adds attention overlay without overwriting entry
ApprovalRequested ==
  /\ (agentState = "running" \/ waitSub = "waiting")
  /\ attnPending = "none"
  /\ attnPending' = "active"
  /\ UNCHANGED <<agentState, entry, waitSub, pendingReady, turnOutcome, readyNotified, errorNotified, turnEndEmitted, agentErrorEmitted>>

\* outcome promise settles (or abort fires / sync throw cleans up) -> clearAttention()
ApprovalMicrotaskSettles ==
  /\ attnPending = "active"
  /\ attnPending' = "settled"
  /\ pendingReady' = FALSE
  /\ IF pendingReady /\ agentState = "idle" /\ waitSub /= "waiting" THEN
       /\ entry' = "ready"
       /\ readyNotified' = TRUE
     ELSE IF entry \in {"ready", "error"} THEN
       /\ UNCHANGED <<entry, readyNotified>>
     ELSE
       /\ entry' = IF (agentState = "running" \/ waitSub = "waiting") THEN "running" ELSE "idle"
       /\ UNCHANGED readyNotified
  /\ UNCHANGED <<agentState, waitSub, turnOutcome, errorNotified, turnEndEmitted, agentErrorEmitted>>

\* agent/error sets entry=needs_attention(error), fires onTurnAttention,
\* records erroredTurns, clears waitingSubagents & pendingReady
AgentError ==
  /\ agentState = "running"
  /\ ~agentErrorEmitted
  /\ agentErrorEmitted' = TRUE
  /\ entry' = "error"
  /\ errorNotified' = TRUE
  /\ turnOutcome' = "errored"
  /\ waitSub' = IF waitSub = "waiting" THEN "done" ELSE waitSub
  /\ pendingReady' = FALSE
  /\ UNCHANGED <<agentState, attnPending, readyNotified, turnEndEmitted>>

\* session/event(turn/end) normal completion with no active subagents
TurnEndNormalNoSubagents ==
  /\ agentState = "running"
  /\ ~turnEndEmitted
  /\ agentState' = "idle"
  /\ turnEndEmitted' = TRUE
  /\ turnOutcome' = IF agentErrorEmitted THEN "errored" ELSE "completed"
  /\ IF agentErrorEmitted THEN
       UNCHANGED <<entry, waitSub, pendingReady, readyNotified, errorNotified>>
     ELSE IF attnPending = "active" THEN
       /\ pendingReady' = TRUE
       /\ UNCHANGED <<entry, waitSub, readyNotified, errorNotified>>
     ELSE
       /\ entry' = "ready"
       /\ readyNotified' = TRUE
       /\ pendingReady' = FALSE
       /\ UNCHANGED <<waitSub, errorNotified>>
  /\ UNCHANGED <<attnPending, agentErrorEmitted>>

\* turn/end normal completion while subagents are still running (allowed even while approval is active)
TurnEndNormalWithSubagents ==
  /\ agentState = "running"
  /\ ~turnEndEmitted
  /\ ~agentErrorEmitted
  /\ agentState' = "idle"
  /\ turnEndEmitted' = TRUE
  /\ waitSub' = "waiting"
  /\ entry' = "running"
  /\ pendingReady' = FALSE
  /\ UNCHANGED <<attnPending, turnOutcome, readyNotified, errorNotified, agentErrorEmitted>>

\* deferForSubagents waitPromise resolves
SubagentWaitResolves ==
  /\ waitSub = "waiting"
  /\ agentState = "idle"
  /\ waitSub' = "done"
  /\ turnOutcome' = "completed"
  /\ IF attnPending = "active" THEN
       /\ pendingReady' = TRUE
       /\ UNCHANGED <<entry, readyNotified>>
     ELSE
       /\ entry' = "ready"
       /\ readyNotified' = TRUE
       /\ pendingReady' = FALSE
  /\ UNCHANGED <<agentState, attnPending, errorNotified, turnEndEmitted, agentErrorEmitted>>

\* deferForSubagents waitPromise rejects
SubagentWaitRejects ==
  /\ waitSub = "waiting"
  /\ agentState = "idle"
  /\ waitSub' = "done"
  /\ UNCHANGED <<agentState, entry, attnPending, pendingReady, turnOutcome, readyNotified, errorNotified, turnEndEmitted, agentErrorEmitted>>

\* session/event(turn/end) with abnormal reason (error / interrupted)
TurnEndAbnormalError ==
  /\ agentState = "running"
  /\ ~turnEndEmitted
  /\ ~agentErrorEmitted
  /\ agentState' = "idle"
  /\ turnEndEmitted' = TRUE
  /\ turnOutcome' = "errored"
  /\ entry' = "error"
  /\ errorNotified' = TRUE
  /\ pendingReady' = FALSE
  /\ UNCHANGED <<attnPending, waitSub, readyNotified, agentErrorEmitted>>

\* agent/disposed clears attention, waitingSubagents, pendingReady, and running entry
AgentDisposed ==
  /\ agentState /= "disposed"
  /\ (agentState = "running" \/ waitSub = "waiting" \/ attnPending = "active")
  /\ agentState' = "disposed"
  /\ turnOutcome' = IF turnOutcome = "active" THEN "disposed" ELSE turnOutcome
  /\ attnPending' = IF attnPending = "active" THEN "settled" ELSE attnPending
  /\ waitSub' = IF waitSub = "waiting" THEN "done" ELSE waitSub
  /\ pendingReady' = FALSE
  /\ entry' = IF entry = "running" THEN "idle" ELSE entry
  /\ UNCHANGED <<readyNotified, errorNotified, turnEndEmitted, agentErrorEmitted>>

\* Terminal stutter action so valid end states satisfy NoDeadlock
Done ==
  /\ agentState \in {"idle", "disposed"}
  /\ waitSub /= "waiting"
  /\ (attnPending /= "active" \/ agentState = "disposed")
  /\ UNCHANGED vars

Next ==
  \/ ApprovalRequested
  \/ ApprovalMicrotaskSettles
  \/ AgentError
  \/ TurnEndNormalNoSubagents
  \/ TurnEndNormalWithSubagents
  \/ SubagentWaitResolves
  \/ SubagentWaitRejects
  \/ TurnEndAbnormalError
  \/ AgentDisposed
  \/ Done

Spec == Init /\ [][Next]_vars

\* --- Safety Invariants ---

CompletedTurnReportsReady ==
  (turnOutcome = "completed" /\ attnPending /= "active" /\ agentState = "idle" /\ waitSub /= "waiting")
    => (Snapshot = "ready" /\ readyNotified)

ErroredTurnPreservesError ==
  (turnOutcome = "errored" /\ attnPending /= "active" /\ agentState = "idle")
    => (Snapshot = "error" /\ errorNotified)

DisposedAgentClearsAttention ==
  (agentState = "disposed") => (Snapshot /= "approval")

SubagentWaitOnlyWhenIdle ==
  waitSub = "waiting" => (agentState = "idle" /\ turnEndEmitted)

NoPrematureReady ==
  turnOutcome \in {"active", "errored"} => ~readyNotified

PendingReadyRequiresActiveAttention ==
  pendingReady => attnPending = "active"

===============================================================================
