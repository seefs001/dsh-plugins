---- MODULE AcpLifecycle ----
(* Formal model of packages/acp-workbench/lib/manager.js session runtime lifecycle.
   Covers: connect, prompt, cancel, request, respond, disconnect, failed, canAutoReap/scheduleIdleReap.
   Synced to commit: 84463883f10d20328b46641f83a1504698292bd0
*)

VARIABLES
  state,
  hasRuntime,
  closing,
  turnActive,
  canceling,
  rpcInFlight,
  hasInteraction,
  remoteIdSet,
  resumable,
  connectPc,
  promptPc,
  promptStale,
  shutdownPc,
  cancelTimerArmed,
  reapedWhileBusy,
  reapedUnresumable

vars == <<
  state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
  hasInteraction, remoteIdSet, resumable, connectPc, promptPc, promptStale,
  shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable
>>

States == {"disconnected", "starting", "idle", "running", "waiting", "canceling", "error"}
ConnectPcs == {"none", "spawning", "note_advertised"}
PromptPcs == {"none", "flushing_running"}
ShutdownPcs == {"none", "disconnecting", "failing"}

IsCurrent == hasRuntime /\ ~closing

CanAutoReap ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ state = "idle"
  /\ ~turnActive
  /\ ~hasInteraction
  /\ remoteIdSet
  /\ resumable

Init ==
  /\ state = "disconnected"
  /\ hasRuntime = FALSE
  /\ closing = FALSE
  /\ turnActive = FALSE
  /\ canceling = FALSE
  /\ rpcInFlight = FALSE
  /\ hasInteraction = FALSE
  /\ remoteIdSet = FALSE
  /\ resumable \in BOOLEAN
  /\ connectPc = "none"
  /\ promptPc = "none"
  /\ promptStale = FALSE
  /\ shutdownPc = "none"
  /\ cancelTimerArmed = FALSE
  /\ reapedWhileBusy = FALSE
  /\ reapedUnresumable = FALSE

(* manager.js:1563-1581 connect() registers runtime and transitions to starting *)
ConnectStart ==
  /\ ~hasRuntime
  /\ connectPc = "none"
  /\ shutdownPc = "none"
  /\ hasRuntime' = TRUE
  /\ closing' = FALSE
  /\ state' = "starting"
  /\ connectPc' = "spawning"
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ UNCHANGED <<remoteIdSet, resumable, promptPc, promptStale, shutdownPc, reapedWhileBusy, reapedUnresumable>>

(* manager.js:1582-1774 connect() opens remote session, passes line 1773 isCurrent check, awaits noteAdvertised *)
ConnectOpenSession ==
  /\ connectPc = "spawning"
  /\ IsCurrent
  /\ remoteIdSet' = TRUE
  /\ connectPc' = "note_advertised"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, resumable, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:1779 connect() resumes after await noteAdvertised and calls transition(session, 'idle') without re-checking isCurrent *)
ConnectFinish ==
  /\ connectPc = "note_advertised"
  /\ state' = "idle"
  /\ connectPc' = "none"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:1581,1597,1724,1773 connect() aborted by isCurrent guard during spawning *)
ConnectAbortSpawning ==
  /\ connectPc = "spawning"
  /\ ~IsCurrent
  /\ connectPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:2286-2302 prompt() passes requireIdle, sets turnId, suspends on await transition(session, 'running') *)
PromptStart ==
  /\ IsCurrent
  /\ state = "idle"
  /\ ~turnActive
  /\ promptPc = "none"
  /\ turnActive' = TRUE
  /\ canceling' = FALSE
  /\ state' = "running"
  /\ promptPc' = "flushing_running"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<hasRuntime, closing, rpcInFlight, hasInteraction, remoteIdSet,
                 resumable, connectPc, shutdownPc, cancelTimerArmed,
                 reapedWhileBusy, reapedUnresumable>>

(* manager.js:2304-2305 prompt() passes isCurrent(session, runtime) & !runtime.canceling and sends session/prompt RPC *)
PromptSendRpc ==
  /\ promptPc = "flushing_running"
  /\ ~promptStale
  /\ IsCurrent
  /\ ~canceling
  /\ rpcInFlight' = TRUE
  /\ promptPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, hasInteraction,
                 remoteIdSet, resumable, connectPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:2304 prompt() throws 'Prompt canceled before sending' without resetting turnId/canceling/cancelTimer *)
PromptAbortedBeforeSend ==
  /\ promptPc = "flushing_running"
  /\ (promptStale \/ ~IsCurrent \/ canceling)
  /\ promptPc' = "none"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, connectPc, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:2309-2356 finishTurn settles RPC, expires interactions, clears turnId/canceling, transitions to idle *)
PromptRpcComplete ==
  /\ IsCurrent
  /\ turnActive
  /\ rpcInFlight
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ state' = "idle"
  /\ UNCHANGED <<hasRuntime, closing, remoteIdSet, resumable, connectPc,
                 promptPc, promptStale, shutdownPc, reapedWhileBusy, reapedUnresumable>>

(* manager.js:1888-1925 request() opens pending interaction and transitions to waiting *)
InteractionOpen ==
  /\ IsCurrent
  /\ ~canceling
  /\ turnActive
  /\ rpcInFlight
  /\ ~hasInteraction
  /\ hasInteraction' = TRUE
  /\ state' = "waiting"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:1928-1970 respond() answers pending interaction and transitions back to running *)
InteractionRespond ==
  /\ IsCurrent
  /\ ~canceling
  /\ hasInteraction
  /\ hasInteraction' = FALSE
  /\ state' = "running"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* manager.js:2598 cancel() while starting delegates directly to disconnect() *)
UserCancelDuringStarting ==
  /\ IsCurrent
  /\ state = "starting"
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 reapedWhileBusy, reapedUnresumable>>

(* manager.js:2599-2614 cancel() during active turn sets canceling, expires interactions, transitions to canceling, arms cancelTimer *)
UserCancelDuringTurn ==
  /\ IsCurrent
  /\ state # "starting"
  /\ turnActive
  /\ ~canceling
  /\ canceling' = TRUE
  /\ hasInteraction' = FALSE
  /\ state' = "canceling"
  /\ cancelTimerArmed' = TRUE
  /\ UNCHANGED <<hasRuntime, closing, turnActive, rpcInFlight, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, shutdownPc,
                 reapedWhileBusy, reapedUnresumable>>

(* manager.js:2612-2614 cancelTimer expires and invokes disconnect('cancel-timeout') *)
CancelTimeout ==
  /\ IsCurrent
  /\ turnActive
  /\ canceling
  /\ cancelTimerArmed
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 reapedWhileBusy, reapedUnresumable>>

(* manager.js:664-702 scheduleIdleReap / canAutoReap triggers disconnect('idle-timeout' | 'idle-evicted') *)
AutoReapIdle ==
  /\ CanAutoReap
  /\ closing' = TRUE
  /\ shutdownPc' = "disconnecting"
  /\ reapedWhileBusy' = (reapedWhileBusy \/ turnActive \/ hasInteraction)
  /\ reapedUnresumable' = (reapedUnresumable \/ ~resumable \/ ~remoteIdSet)
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, connectPc, promptPc,
                 promptStale, cancelTimerArmed>>

(* manager.js:2647-2661 disconnect() marks closing, expires interactions, starts async shutdown *)
UserDisconnect ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 reapedWhileBusy, reapedUnresumable>>

(* manager.js:2617-2632 failed() on child process exit/error marks closing and starts async failure shutdown *)
ProcessCrash ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "failing"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 reapedWhileBusy, reapedUnresumable>>

(* manager.js:2669-2678 disconnect shutdown finishes: transitions to disconnected and deletes runtime *)
FinishDisconnect ==
  /\ shutdownPc = "disconnecting"
  /\ state' = "disconnected"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ promptStale' = (promptPc # "none")
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<remoteIdSet, resumable, connectPc, promptPc, reapedWhileBusy, reapedUnresumable>>

(* manager.js:2636-2641 failed shutdown finishes: transitions to error and deletes runtime *)
FinishFailed ==
  /\ shutdownPc = "failing"
  /\ state' = "error"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ promptStale' = (promptPc # "none")
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<remoteIdSet, resumable, connectPc, promptPc, reapedWhileBusy, reapedUnresumable>>

Next ==
  \/ ConnectStart
  \/ ConnectOpenSession
  \/ ConnectFinish
  \/ ConnectAbortSpawning
  \/ PromptStart
  \/ PromptSendRpc
  \/ PromptAbortedBeforeSend
  \/ PromptRpcComplete
  \/ InteractionOpen
  \/ InteractionRespond
  \/ UserCancelDuringStarting
  \/ UserCancelDuringTurn
  \/ CancelTimeout
  \/ AutoReapIdle
  \/ UserDisconnect
  \/ ProcessCrash
  \/ FinishDisconnect
  \/ FinishFailed

Spec == Init /\ [][Next]_vars

TypeOK ==
  /\ state \in States
  /\ hasRuntime \in BOOLEAN
  /\ closing \in BOOLEAN
  /\ turnActive \in BOOLEAN
  /\ canceling \in BOOLEAN
  /\ rpcInFlight \in BOOLEAN
  /\ hasInteraction \in BOOLEAN
  /\ remoteIdSet \in BOOLEAN
  /\ resumable \in BOOLEAN
  /\ connectPc \in ConnectPcs
  /\ promptPc \in PromptPcs
  /\ promptStale \in BOOLEAN
  /\ shutdownPc \in ShutdownPcs
  /\ cancelTimerArmed \in BOOLEAN
  /\ reapedWhileBusy \in BOOLEAN
  /\ reapedUnresumable \in BOOLEAN

(* Invariant 1: A session with no registered runtime must not claim an active state. *)
StateRuntimeAlignment ==
  (~hasRuntime /\ shutdownPc = "none") => state \in {"disconnected", "error"}

(* Invariant 2: A live runtime with an active turn must have a flushing prompt or in-flight RPC. *)
NoOrphanedTurn ==
  (IsCurrent /\ turnActive) => ((promptPc = "flushing_running" /\ ~promptStale) \/ rpcInFlight)

(* Invariant 3: A cancel timer on a live runtime must correspond to a flushing or in-flight prompt. *)
CancelTimerNeedsRpc ==
  (IsCurrent /\ cancelTimerArmed) => ((promptPc = "flushing_running" /\ ~promptStale) \/ rpcInFlight)

(* Invariant 4: Waiting state on a live runtime always has a pending interaction and active turn. *)
WaitingRequiresInteraction ==
  (IsCurrent /\ state = "waiting") => (hasInteraction /\ turnActive)

(* Invariant 5: Idle auto-reap never disconnects a session that cannot be resumed/loaded. *)
NoUnresumableAutoReap == ~reapedUnresumable

(* Invariant 6: Idle auto-reap never disconnects a session with an active turn or interaction. *)
NoBusyAutoReap == ~reapedWhileBusy

====
