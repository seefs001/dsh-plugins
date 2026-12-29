---- MODULE AcpConfigure ----
(* Sync commit: eb046fa
   Formal model of packages/acp-workbench/lib/manager.js configure() vs shutdown.
   Models:
   - clearIdleTimer(runtime) upon entering configure() (22516d9)
   - primary config RPC -> isCurrent check
   - optional noteAdvertised() -> isCurrent check
   - optional needsYoloSync session/resume RPC -> isCurrent check
*)

VARIABLES
  state,
  hasRuntime,
  closing,
  idleTimerArmed,
  configPc,
  shutdownPc

vars == <<state, hasRuntime, closing, idleTimerArmed, configPc, shutdownPc>>

States == {"disconnected", "starting", "idle", "error"}
ConfigPcs == {"none", "rpc", "note_advertised", "yolo_resume"}
ShutdownPcs == {"none", "disconnecting", "failing"}

IsCurrent == hasRuntime /\ ~closing

Init ==
  /\ state = "idle"
  /\ hasRuntime = TRUE
  /\ closing = FALSE
  /\ idleTimerArmed \in BOOLEAN
  /\ configPc = "none"
  /\ shutdownPc = "none"

ConfigureStart ==
  /\ IsCurrent
  /\ state = "idle"
  /\ configPc = "none"
  /\ state' = "starting"
  /\ idleTimerArmed' = FALSE
  /\ configPc' = "rpc"
  /\ UNCHANGED <<hasRuntime, closing, shutdownPc>>

ConfigureRpcDone ==
  /\ configPc = "rpc"
  /\ IsCurrent
  /\ configPc' \in {"note_advertised", "yolo_resume"}
  /\ UNCHANGED <<state, hasRuntime, closing, idleTimerArmed, shutdownPc>>

ConfigureRpcAborted ==
  /\ configPc = "rpc"
  /\ ~IsCurrent
  /\ configPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, idleTimerArmed, shutdownPc>>

ConfigureNoteAdvertisedNext ==
  /\ configPc = "note_advertised"
  /\ IsCurrent
  /\ configPc' = "yolo_resume"
  /\ UNCHANGED <<state, hasRuntime, closing, idleTimerArmed, shutdownPc>>

(* manager.js re-checks isCurrent(session, runtime) after await noteAdvertised / session/resume before transition('idle') *)
ConfigureFinish ==
  /\ configPc \in {"note_advertised", "yolo_resume"}
  /\ IsCurrent
  /\ state' = "idle"
  /\ configPc' = "none"
  /\ UNCHANGED <<hasRuntime, closing, idleTimerArmed, shutdownPc>>

ConfigurePostAwaitAborted ==
  /\ configPc \in {"note_advertised", "yolo_resume"}
  /\ ~IsCurrent
  /\ configPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, idleTimerArmed, shutdownPc>>

CancelOrDisconnect ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ idleTimerArmed' = FALSE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, configPc>>

ProcessCrash ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ idleTimerArmed' = FALSE
  /\ shutdownPc' = "failing"
  /\ UNCHANGED <<state, hasRuntime, configPc>>

FinishDisconnect ==
  /\ shutdownPc = "disconnecting"
  /\ state' = "disconnected"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ idleTimerArmed' = FALSE
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<configPc>>

FinishFailed ==
  /\ shutdownPc = "failing"
  /\ state' = "error"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ idleTimerArmed' = FALSE
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<configPc>>

Done ==
  /\ ~hasRuntime
  /\ shutdownPc = "none"
  /\ configPc = "none"
  /\ UNCHANGED vars

Next ==
  \/ ConfigureStart
  \/ ConfigureRpcDone
  \/ ConfigureRpcAborted
  \/ ConfigureNoteAdvertisedNext
  \/ ConfigureFinish
  \/ ConfigurePostAwaitAborted
  \/ CancelOrDisconnect
  \/ ProcessCrash
  \/ FinishDisconnect
  \/ FinishFailed
  \/ Done

Spec == Init /\ [][Next]_vars

TypeOK ==
  /\ state \in States
  /\ hasRuntime \in BOOLEAN
  /\ closing \in BOOLEAN
  /\ idleTimerArmed \in BOOLEAN
  /\ configPc \in ConfigPcs
  /\ shutdownPc \in ShutdownPcs

StateRuntimeAlignment ==
  (~hasRuntime /\ shutdownPc = "none") => state \in {"disconnected", "error"}

NoIdleTimerDuringConfigure ==
  configPc # "none" => ~idleTimerArmed

====
