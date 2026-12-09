---- MODULE AcpLifecycle ----
(* Post-fix formal model of packages/acp-workbench/lib/manager.js session runtime lifecycle.
   Reflects fixes:
   1. connect() re-checks isCurrent(session, runtime) after await noteAdvertised before transition('idle')
   2. prompt() clears turnId/canceling/cancelTimer and transitions to idle when canceling before sending RPC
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

ConnectOpenSession ==
  /\ connectPc = "spawning"
  /\ IsCurrent
  /\ remoteIdSet' = TRUE
  /\ connectPc' = "note_advertised"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, resumable, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* Fixed: manager.js re-checks isCurrent(session, runtime) after await noteAdvertised *)
ConnectFinish ==
  /\ connectPc = "note_advertised"
  /\ IsCurrent
  /\ state' = "idle"
  /\ connectPc' = "none"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

ConnectAbortNoteAdvertised ==
  /\ connectPc = "note_advertised"
  /\ ~IsCurrent
  /\ connectPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

ConnectAbortSpawning ==
  /\ connectPc = "spawning"
  /\ ~IsCurrent
  /\ connectPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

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

(* Stale / disconnected before sending: runtime already torn down *)
PromptAbortedDisconnected ==
  /\ promptPc = "flushing_running"
  /\ (promptStale \/ ~IsCurrent)
  /\ promptPc' = "none"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, connectPc, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

(* Fixed: live runtime canceled before sending clears turnId/canceling/cancelTimer and returns to idle *)
PromptCanceledBeforeSend ==
  /\ promptPc = "flushing_running"
  /\ ~promptStale
  /\ IsCurrent
  /\ canceling
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ hasInteraction' = FALSE
  /\ state' = "idle"
  /\ promptPc' = "none"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<hasRuntime, closing, rpcInFlight, remoteIdSet, resumable,
                 connectPc, shutdownPc, reapedWhileBusy, reapedUnresumable>>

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

InteractionRespond ==
  /\ IsCurrent
  /\ ~canceling
  /\ hasInteraction
  /\ hasInteraction' = FALSE
  /\ state' = "running"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable>>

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

AutoReapIdle ==
  /\ CanAutoReap
  /\ closing' = TRUE
  /\ shutdownPc' = "disconnecting"
  /\ reapedWhileBusy' = (reapedWhileBusy \/ turnActive \/ hasInteraction)
  /\ reapedUnresumable' = (reapedUnresumable \/ ~resumable \/ ~remoteIdSet)
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight,
                 hasInteraction, remoteIdSet, resumable, connectPc, promptPc,
                 promptStale, cancelTimerArmed>>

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
  \/ ConnectAbortNoteAdvertised
  \/ ConnectAbortSpawning
  \/ PromptStart
  \/ PromptSendRpc
  \/ PromptAbortedDisconnected
  \/ PromptCanceledBeforeSend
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

StateRuntimeAlignment ==
  (~hasRuntime /\ shutdownPc = "none") => state \in {"disconnected", "error"}

NoOrphanedTurn ==
  (IsCurrent /\ turnActive) => ((promptPc = "flushing_running" /\ ~promptStale) \/ rpcInFlight)

CancelTimerNeedsRpc ==
  (IsCurrent /\ cancelTimerArmed) => ((promptPc = "flushing_running" /\ ~promptStale) \/ rpcInFlight)

WaitingRequiresInteraction ==
  (IsCurrent /\ state = "waiting") => (hasInteraction /\ turnActive)

NoUnresumableAutoReap == ~reapedUnresumable

NoBusyAutoReap == ~reapedWhileBusy

====
