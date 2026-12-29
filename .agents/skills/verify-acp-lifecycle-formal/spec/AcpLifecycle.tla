---- MODULE AcpLifecycle ----
(* Sync commit: eb046fa
   Formal model of packages/acp-workbench/lib/manager.js session runtime lifecycle:
   1. connect() re-checks isCurrent(session, runtime) after await noteAdvertised before transition('idle')
   2. prompt() clears turnId/canceling/cancelTimer and transitions to idle when canceling before sending RPC
   3. Startup/delegation idle lease guard (22516d9): acquireIdleLease() / idleLeases blocks canAutoReap()
   4. Background task lifecycle & deferred turn end (3c716e5, ad6cffc):
      - asyncToolWakeup defers turn completion (deferredEnd) until open background tasks settle or user detaches
      - detachDeferred() marks open tasks detached and transitions back to idle while tasks keep running
      - cancel() during deferredEnd finishes immediately without arming cancelTimer
      - stopBackgroundTask() handles rpc (with race guard against natural settlement), agent, and reconnect modes
      - canAutoReap() blocks idle auto-reap while any background task is running or stopping
*)

VARIABLES
  state,
  hasRuntime,
  closing,
  turnActive,
  canceling,
  rpcInFlight,
  deferredEnd,
  bgTask,
  bgDetached,
  stopRpcInFlight,
  stopRpcStale,
  hasInteraction,
  idleLeaseHeld,
  remoteIdSet,
  resumable,
  connectPc,
  promptPc,
  promptStale,
  shutdownPc,
  cancelTimerArmed,
  reapedWhileBusy,
  reapedUnresumable,
  reapedWhileLeased,
  reapedWithBgTask,
  bgResurrected

vars == <<
  state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
  bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
  idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc, promptStale,
  shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable,
  reapedWhileLeased, reapedWithBgTask, bgResurrected
>>

States == {"disconnected", "starting", "idle", "running", "waiting", "canceling", "error"}
BgTaskStates == {"none", "running", "stopping"}
ConnectPcs == {"none", "spawning", "note_advertised"}
PromptPcs == {"none", "flushing_running"}
ShutdownPcs == {"none", "disconnecting", "failing"}

IsCurrent == hasRuntime /\ ~closing
HasRunningBgTask == bgTask \in {"running", "stopping"}

CanAutoReap ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ ~idleLeaseHeld
  /\ state = "idle"
  /\ ~turnActive
  /\ ~hasInteraction
  /\ ~HasRunningBgTask
  /\ remoteIdSet
  /\ resumable

Init ==
  /\ state = "disconnected"
  /\ hasRuntime = FALSE
  /\ closing = FALSE
  /\ turnActive = FALSE
  /\ canceling = FALSE
  /\ rpcInFlight = FALSE
  /\ deferredEnd = FALSE
  /\ bgTask = "none"
  /\ bgDetached = FALSE
  /\ stopRpcInFlight = FALSE
  /\ stopRpcStale = FALSE
  /\ hasInteraction = FALSE
  /\ idleLeaseHeld = FALSE
  /\ remoteIdSet = FALSE
  /\ resumable \in BOOLEAN
  /\ connectPc = "none"
  /\ promptPc = "none"
  /\ promptStale = FALSE
  /\ shutdownPc = "none"
  /\ cancelTimerArmed = FALSE
  /\ reapedWhileBusy = FALSE
  /\ reapedUnresumable = FALSE
  /\ reapedWhileLeased = FALSE
  /\ reapedWithBgTask = FALSE
  /\ bgResurrected = FALSE

AcquireIdleLease ==
  /\ ~idleLeaseHeld
  /\ idleLeaseHeld' = TRUE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

ReleaseIdleLease ==
  /\ idleLeaseHeld
  /\ idleLeaseHeld' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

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
  /\ deferredEnd' = FALSE
  /\ bgTask' = "none"
  /\ bgDetached' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ UNCHANGED <<stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet, resumable,
                 promptPc, promptStale, shutdownPc, reapedWhileBusy, reapedUnresumable,
                 reapedWhileLeased, reapedWithBgTask, bgResurrected>>

ConnectOpenSession ==
  /\ connectPc = "spawning"
  /\ IsCurrent
  /\ remoteIdSet' = TRUE
  /\ connectPc' = "note_advertised"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, resumable, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

(* manager.js re-checks isCurrent(session, runtime) after await noteAdvertised *)
ConnectFinish ==
  /\ connectPc = "note_advertised"
  /\ IsCurrent
  /\ state' = "idle"
  /\ connectPc' = "none"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, remoteIdSet, resumable, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

ConnectAbortNoteAdvertised ==
  /\ connectPc = "note_advertised"
  /\ ~IsCurrent
  /\ connectPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, remoteIdSet, resumable, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

ConnectAbortSpawning ==
  /\ connectPc = "spawning"
  /\ ~IsCurrent
  /\ connectPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, remoteIdSet, resumable, promptPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

PromptStart ==
  /\ IsCurrent
  /\ state = "idle"
  /\ ~turnActive
  /\ promptPc = "none"
  /\ turnActive' = TRUE
  /\ canceling' = FALSE
  /\ deferredEnd' = FALSE
  /\ state' = "running"
  /\ promptPc' = "flushing_running"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<hasRuntime, closing, rpcInFlight, bgTask, bgDetached, stopRpcInFlight,
                 stopRpcStale, hasInteraction, idleLeaseHeld, remoteIdSet, resumable,
                 connectPc, shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable,
                 reapedWhileLeased, reapedWithBgTask, bgResurrected>>

PromptSendRpc ==
  /\ promptPc = "flushing_running"
  /\ ~promptStale
  /\ IsCurrent
  /\ ~canceling
  /\ rpcInFlight' = TRUE
  /\ promptPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, remoteIdSet, resumable, connectPc, promptStale, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

(* Stale / disconnected before sending: runtime already torn down *)
PromptAbortedDisconnected ==
  /\ promptPc = "flushing_running"
  /\ (promptStale \/ ~IsCurrent)
  /\ promptPc' = "none"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, remoteIdSet, resumable, connectPc, shutdownPc,
                 cancelTimerArmed, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

(* Live runtime canceled before sending clears turnId/canceling/cancelTimer and returns to idle *)
PromptCanceledBeforeSend ==
  /\ promptPc = "flushing_running"
  /\ ~promptStale
  /\ IsCurrent
  /\ canceling
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ hasInteraction' = FALSE
  /\ deferredEnd' = FALSE
  /\ state' = "idle"
  /\ promptPc' = "none"
  /\ promptStale' = FALSE
  /\ UNCHANGED <<hasRuntime, closing, rpcInFlight, bgTask, bgDetached, stopRpcInFlight,
                 stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc, shutdownPc,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

(* Background tool or async_task spawns during an active turn *)
BgTaskSpawn ==
  /\ IsCurrent
  /\ turnActive
  /\ rpcInFlight
  /\ bgTask = "none"
  /\ bgTask' = "running"
  /\ bgDetached' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 stopRpcInFlight, stopRpcStale, hasInteraction, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, shutdownPc, cancelTimerArmed,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

(* Normal session/prompt RPC completion: settles non-detached turn background task, keeps detached ones *)
PromptRpcComplete ==
  /\ IsCurrent
  /\ turnActive
  /\ rpcInFlight
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ deferredEnd' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ state' = "idle"
  /\ bgTask' = IF ~bgDetached THEN "none" ELSE bgTask
  /\ UNCHANGED <<hasRuntime, closing, bgDetached, stopRpcInFlight, stopRpcStale, idleLeaseHeld,
                 remoteIdSet, resumable, connectPc, promptPc, promptStale, shutdownPc,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

(* Antigravity asyncToolWakeup: session/prompt resolves with end_turn while a background call is still open.
   Does NOT expire open interactions; leaves state/hasInteraction intact until finishTurn(). *)
PromptRpcDeferEnd ==
  /\ IsCurrent
  /\ turnActive
  /\ rpcInFlight
  /\ ~canceling
  /\ HasRunningBgTask
  /\ ~deferredEnd
  /\ rpcInFlight' = FALSE
  /\ deferredEnd' = TRUE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, bgTask, bgDetached,
                 stopRpcInFlight, stopRpcStale, hasInteraction, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, shutdownPc, cancelTimerArmed,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

(* Deferred turn completes naturally once background task settles *)
DeferredFinishNatural ==
  /\ IsCurrent
  /\ turnActive
  /\ deferredEnd
  /\ bgTask = "none"
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ deferredEnd' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ state' = "idle"
  /\ UNCHANGED <<hasRuntime, closing, rpcInFlight, bgTask, bgDetached, stopRpcInFlight,
                 stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc,
                 promptStale, shutdownPc, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

(* detachDeferred(session): promotes open background tasks to detached and finishes turn -> idle *)
DetachDeferred ==
  /\ IsCurrent
  /\ ~canceling
  /\ deferredEnd
  /\ bgDetached' = HasRunningBgTask
  /\ deferredEnd' = FALSE
  /\ turnActive' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ state' = "idle"
  /\ UNCHANGED <<hasRuntime, closing, canceling, rpcInFlight, bgTask, stopRpcInFlight,
                 stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc,
                 promptStale, shutdownPc, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

(* Background task completes/fails/cancels asynchronously from CLI *)
BgTaskSettled ==
  /\ IsCurrent
  /\ HasRunningBgTask
  /\ bgTask' = "none"
  /\ bgDetached' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 stopRpcInFlight, stopRpcStale, hasInteraction, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, shutdownPc, cancelTimerArmed,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

(* stopBackgroundTask(mode='rpc'): marks stopping and starts _session/async_task/stop RPC *)
StopBgRpcStart ==
  /\ IsCurrent
  /\ bgTask = "running"
  /\ ~stopRpcInFlight
  /\ bgTask' = "stopping"
  /\ stopRpcInFlight' = TRUE
  /\ stopRpcStale' = FALSE
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgDetached, hasInteraction, idleLeaseHeld, remoteIdSet, resumable, connectPc,
                 promptPc, promptStale, shutdownPc, cancelTimerArmed, reapedWhileBusy,
                 reapedUnresumable, reapedWhileLeased, reapedWithBgTask, bgResurrected>>

(* _session/async_task/stop RPC succeeds: cancels task only if current runtime and still stopping *)
StopBgRpcComplete ==
  /\ stopRpcInFlight
  /\ stopRpcInFlight' = FALSE
  /\ stopRpcStale' = FALSE
  /\ IF ~stopRpcStale /\ IsCurrent /\ bgTask = "stopping"
     THEN /\ bgTask' = "none"
          /\ bgDetached' = FALSE
     ELSE UNCHANGED <<bgTask, bgDetached>>
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 hasInteraction, idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc,
                 promptStale, shutdownPc, cancelTimerArmed, reapedWhileBusy, reapedUnresumable,
                 reapedWhileLeased, reapedWithBgTask, bgResurrected>>

(* _session/async_task/stop RPC fails or declines: restores 'running' ONLY if still 'stopping' *)
StopBgRpcFailOrDecline ==
  /\ stopRpcInFlight
  /\ stopRpcInFlight' = FALSE
  /\ stopRpcStale' = FALSE
  /\ IF ~stopRpcStale /\ IsCurrent /\ bgTask = "stopping"
     THEN /\ bgTask' = "running"
          /\ UNCHANGED bgResurrected
     ELSE /\ UNCHANGED bgTask
          /\ bgResurrected' = (bgResurrected \/ (~stopRpcStale /\ IsCurrent /\ bgTask = "none" /\ bgTask' = "running"))
  /\ UNCHANGED <<state, hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgDetached, hasInteraction, idleLeaseHeld, remoteIdSet, resumable, connectPc,
                 promptPc, promptStale, shutdownPc, cancelTimerArmed, reapedWhileBusy,
                 reapedUnresumable, reapedWhileLeased, reapedWithBgTask>>

(* stopBackgroundTask(mode='agent'): detaches deferred turn if active, then marks task stopping *)
StopBgAgent ==
  /\ IsCurrent
  /\ bgTask = "running"
  /\ ~stopRpcInFlight
  /\ (~turnActive \/ (deferredEnd /\ ~canceling))
  /\ bgTask' = "stopping"
  /\ IF deferredEnd
     THEN /\ bgDetached' = TRUE
          /\ deferredEnd' = FALSE
          /\ turnActive' = FALSE
          /\ hasInteraction' = FALSE
          /\ cancelTimerArmed' = FALSE
          /\ state' = "idle"
     ELSE UNCHANGED <<bgDetached, deferredEnd, turnActive, hasInteraction, cancelTimerArmed, state>>
  /\ UNCHANGED <<hasRuntime, closing, canceling, rpcInFlight, stopRpcInFlight, stopRpcStale,
                 idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 shutdownPc, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

(* stopBackgroundTask(mode='reconnect'): cancels active background tasks and disconnects *)
StopBgReconnect ==
  /\ IsCurrent
  /\ HasRunningBgTask
  /\ shutdownPc = "none"
  /\ bgTask' = "none"
  /\ bgDetached' = FALSE
  /\ closing' = TRUE
  /\ deferredEnd' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight, stopRpcInFlight,
                 stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc,
                 promptStale, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

InteractionOpen ==
  /\ IsCurrent
  /\ ~canceling
  /\ turnActive
  /\ (rpcInFlight \/ deferredEnd)
  /\ ~hasInteraction
  /\ hasInteraction' = TRUE
  /\ state' = "waiting"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, shutdownPc, cancelTimerArmed,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

InteractionRespond ==
  /\ IsCurrent
  /\ ~canceling
  /\ hasInteraction
  /\ hasInteraction' = FALSE
  /\ state' = "running"
  /\ UNCHANGED <<hasRuntime, closing, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, shutdownPc, cancelTimerArmed,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

UserCancelDuringStarting ==
  /\ IsCurrent
  /\ state = "starting"
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, reapedWhileBusy, reapedUnresumable,
                 reapedWhileLeased, reapedWithBgTask, bgResurrected>>

UserCancelDuringTurn ==
  /\ IsCurrent
  /\ state # "starting"
  /\ turnActive
  /\ ~deferredEnd
  /\ ~canceling
  /\ canceling' = TRUE
  /\ hasInteraction' = FALSE
  /\ state' = "canceling"
  /\ cancelTimerArmed' = TRUE
  /\ UNCHANGED <<hasRuntime, closing, turnActive, rpcInFlight, deferredEnd, bgTask, bgDetached,
                 stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc,
                 promptPc, promptStale, shutdownPc, reapedWhileBusy, reapedUnresumable,
                 reapedWhileLeased, reapedWithBgTask, bgResurrected>>

(* cancel(session) during deferredEnd: finishes deferred turn immediately without arming cancelTimer *)
UserCancelDuringDeferred ==
  /\ IsCurrent
  /\ turnActive
  /\ deferredEnd
  /\ ~canceling
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ deferredEnd' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ state' = "idle"
  /\ bgTask' = IF ~bgDetached THEN "none" ELSE bgTask
  /\ UNCHANGED <<hasRuntime, closing, rpcInFlight, bgDetached, stopRpcInFlight, stopRpcStale,
                 idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 shutdownPc, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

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
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet,
                 resumable, connectPc, promptPc, promptStale, reapedWhileBusy, reapedUnresumable,
                 reapedWhileLeased, reapedWithBgTask, bgResurrected>>

AutoReapIdle ==
  /\ CanAutoReap
  /\ closing' = TRUE
  /\ shutdownPc' = "disconnecting"
  /\ reapedWhileBusy' = (reapedWhileBusy \/ turnActive \/ hasInteraction)
  /\ reapedUnresumable' = (reapedUnresumable \/ ~resumable \/ ~remoteIdSet)
  /\ reapedWhileLeased' = (reapedWhileLeased \/ idleLeaseHeld)
  /\ reapedWithBgTask' = (reapedWithBgTask \/ HasRunningBgTask)
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight, deferredEnd,
                 bgTask, bgDetached, stopRpcInFlight, stopRpcStale, hasInteraction,
                 idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc, promptStale,
                 cancelTimerArmed, bgResurrected>>

UserDisconnect ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ deferredEnd' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight, bgTask, bgDetached,
                 stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc,
                 promptPc, promptStale, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

ProcessCrash ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ deferredEnd' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ shutdownPc' = "failing"
  /\ UNCHANGED <<state, hasRuntime, turnActive, canceling, rpcInFlight, bgTask, bgDetached,
                 stopRpcInFlight, stopRpcStale, idleLeaseHeld, remoteIdSet, resumable, connectPc,
                 promptPc, promptStale, reapedWhileBusy, reapedUnresumable, reapedWhileLeased,
                 reapedWithBgTask, bgResurrected>>

FinishDisconnect ==
  /\ shutdownPc = "disconnecting"
  /\ state' = "disconnected"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ deferredEnd' = FALSE
  /\ bgTask' = "none"
  /\ bgDetached' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ promptStale' = (promptPc # "none")
  /\ stopRpcStale' = (stopRpcStale \/ stopRpcInFlight)
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<stopRpcInFlight, idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

FinishFailed ==
  /\ shutdownPc = "failing"
  /\ state' = "error"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ turnActive' = FALSE
  /\ canceling' = FALSE
  /\ rpcInFlight' = FALSE
  /\ deferredEnd' = FALSE
  /\ bgTask' = "none"
  /\ bgDetached' = FALSE
  /\ hasInteraction' = FALSE
  /\ cancelTimerArmed' = FALSE
  /\ promptStale' = (promptPc # "none")
  /\ stopRpcStale' = (stopRpcStale \/ stopRpcInFlight)
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<stopRpcInFlight, idleLeaseHeld, remoteIdSet, resumable, connectPc, promptPc,
                 reapedWhileBusy, reapedUnresumable, reapedWhileLeased, reapedWithBgTask,
                 bgResurrected>>

Next ==
  \/ AcquireIdleLease
  \/ ReleaseIdleLease
  \/ ConnectStart
  \/ ConnectOpenSession
  \/ ConnectFinish
  \/ ConnectAbortNoteAdvertised
  \/ ConnectAbortSpawning
  \/ PromptStart
  \/ PromptSendRpc
  \/ PromptAbortedDisconnected
  \/ PromptCanceledBeforeSend
  \/ BgTaskSpawn
  \/ PromptRpcComplete
  \/ PromptRpcDeferEnd
  \/ DeferredFinishNatural
  \/ DetachDeferred
  \/ BgTaskSettled
  \/ StopBgRpcStart
  \/ StopBgRpcComplete
  \/ StopBgRpcFailOrDecline
  \/ StopBgAgent
  \/ StopBgReconnect
  \/ InteractionOpen
  \/ InteractionRespond
  \/ UserCancelDuringStarting
  \/ UserCancelDuringTurn
  \/ UserCancelDuringDeferred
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
  /\ deferredEnd \in BOOLEAN
  /\ bgTask \in BgTaskStates
  /\ bgDetached \in BOOLEAN
  /\ stopRpcInFlight \in BOOLEAN
  /\ stopRpcStale \in BOOLEAN
  /\ hasInteraction \in BOOLEAN
  /\ idleLeaseHeld \in BOOLEAN
  /\ remoteIdSet \in BOOLEAN
  /\ resumable \in BOOLEAN
  /\ connectPc \in ConnectPcs
  /\ promptPc \in PromptPcs
  /\ promptStale \in BOOLEAN
  /\ shutdownPc \in ShutdownPcs
  /\ cancelTimerArmed \in BOOLEAN
  /\ reapedWhileBusy \in BOOLEAN
  /\ reapedUnresumable \in BOOLEAN
  /\ reapedWhileLeased \in BOOLEAN
  /\ reapedWithBgTask \in BOOLEAN
  /\ bgResurrected \in BOOLEAN

StateRuntimeAlignment ==
  (~hasRuntime /\ shutdownPc = "none") => state \in {"disconnected", "error"}

NoOrphanedTurn ==
  (IsCurrent /\ turnActive) => ((promptPc = "flushing_running" /\ ~promptStale) \/ rpcInFlight \/ deferredEnd)

CancelTimerNeedsRpc ==
  (IsCurrent /\ cancelTimerArmed) => ((promptPc = "flushing_running" /\ ~promptStale) \/ rpcInFlight)

WaitingRequiresInteraction ==
  (IsCurrent /\ state = "waiting") => (hasInteraction /\ turnActive)

NoUnresumableAutoReap == ~reapedUnresumable

NoBusyAutoReap == ~reapedWhileBusy

NoLeasedAutoReap == ~reapedWhileLeased

NoBgTaskAutoReap == ~reapedWithBgTask

DeferredRequiresTurn ==
  (IsCurrent /\ deferredEnd) => (turnActive /\ ~rpcInFlight)

StopRpcNeverResurrectsSettled == ~bgResurrected

====
