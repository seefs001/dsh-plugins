---- MODULE AcpConfigure ----
(* Post-fix formal model of packages/acp-workbench/lib/manager.js configure() vs shutdown. *)

VARIABLES
  state,
  hasRuntime,
  closing,
  configPc,
  shutdownPc

vars == <<state, hasRuntime, closing, configPc, shutdownPc>>

States == {"disconnected", "starting", "idle", "error"}
ConfigPcs == {"none", "rpc", "note_advertised"}
ShutdownPcs == {"none", "disconnecting", "failing"}

IsCurrent == hasRuntime /\ ~closing

Init ==
  /\ state = "idle"
  /\ hasRuntime = TRUE
  /\ closing = FALSE
  /\ configPc = "none"
  /\ shutdownPc = "none"

ConfigureStart ==
  /\ IsCurrent
  /\ state = "idle"
  /\ configPc = "none"
  /\ state' = "starting"
  /\ configPc' = "rpc"
  /\ UNCHANGED <<hasRuntime, closing, shutdownPc>>

ConfigureRpcDone ==
  /\ configPc = "rpc"
  /\ IsCurrent
  /\ configPc' = "note_advertised"
  /\ UNCHANGED <<state, hasRuntime, closing, shutdownPc>>

ConfigureRpcAborted ==
  /\ configPc = "rpc"
  /\ ~IsCurrent
  /\ configPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, shutdownPc>>

(* Fixed: manager.js re-checks isCurrent(session, runtime) after await noteAdvertised before transition('idle') *)
ConfigureFinish ==
  /\ configPc = "note_advertised"
  /\ IsCurrent
  /\ state' = "idle"
  /\ configPc' = "none"
  /\ UNCHANGED <<hasRuntime, closing, shutdownPc>>

ConfigureNoteAdvertisedAborted ==
  /\ configPc = "note_advertised"
  /\ ~IsCurrent
  /\ configPc' = "none"
  /\ UNCHANGED <<state, hasRuntime, closing, shutdownPc>>

CancelOrDisconnect ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ shutdownPc' = "disconnecting"
  /\ UNCHANGED <<state, hasRuntime, configPc>>

ProcessCrash ==
  /\ IsCurrent
  /\ shutdownPc = "none"
  /\ closing' = TRUE
  /\ shutdownPc' = "failing"
  /\ UNCHANGED <<state, hasRuntime, configPc>>

FinishDisconnect ==
  /\ shutdownPc = "disconnecting"
  /\ state' = "disconnected"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
  /\ shutdownPc' = "none"
  /\ UNCHANGED <<configPc>>

FinishFailed ==
  /\ shutdownPc = "failing"
  /\ state' = "error"
  /\ hasRuntime' = FALSE
  /\ closing' = FALSE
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
  \/ ConfigureFinish
  \/ ConfigureNoteAdvertisedAborted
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
  /\ configPc \in ConfigPcs
  /\ shutdownPc \in ShutdownPcs

StateRuntimeAlignment ==
  (~hasRuntime /\ shutdownPc = "none") => state \in {"disconnected", "error"}

====
