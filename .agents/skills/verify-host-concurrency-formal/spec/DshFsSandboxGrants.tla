---- MODULE DshFsSandboxGrants ----
(*
  Sync commit: eb046fa
  Models attachDshFsHostRuntime sandboxPolicy writable-root grant reconciliation
  and role-based failover across registered dsh-fs.js host-runtime adapters:
  - 9 byte-identical full host-runtime copies (cheat-sheet, event-router,
    model-favorites, paseo-hub, pi-tools, prompt-shortcut, roles,
    session-groups, task-board), sharing dsh-fs.bus.v1 with 3 mount-client
    adapters (acp-workbench, github-panel, herdr) and 2 lightweight helpers
    (annotations, config-backup).
  - Role-based failover (5df3460):
      registrations Set + electRole/releaseRole elect a single sandboxOwner
      across eligible plugins; pending/active failure or plugin dispose releases
      grants, clears sandboxOwner, and immediately promotes an eligible standby.
  - Per-session serialized reconciliation:
      reconcileStateBySession ({ running, dirty, epoch }) serializes per-session
      reconciliation with a dirty coalescing loop and epoch checks after every
      await; disposed-owner in-flight runners exit without mutating grants.
*)

EXTENDS Integers

VARIABLES
  p1,             \* "pending" | "standby" | "active" | "failed" | "disposed"
  p2,             \* "unregistered" | "standby" | "pending" | "active" | "failed" | "disposed"
  owner,          \* "none" | "p1" | "p2" (bus.hostRuntime.sandboxOwner)
  mounted,        \* BOOLEAN: whether global-rw mount M is currently registered in bus.mounts
  session,        \* "none" | "live" | "disposed"
  sessionTracked, \* BOOLEAN: whether the active owner's liveSessions contains session
  granted,        \* BOOLEAN: whether M currently has an active registerWritableRoot grant
  epoch,          \* 0..5: per-session reconcile epoch on current active owner
  dirty,          \* BOOLEAN: whether another reconcile pass is queued on active owner
  runner,         \* "idle" | "snap_no" | "snap_yes": active owner's per-session runner
  runEpoch,       \* 0..5: epoch captured at start of active runner's current iteration
  staleRunner,    \* BOOLEAN: disposed owner had an in-flight reconcile awaiting exit
  ops             \* 0..2: bounded mount toggle count

vars == <<
  p1, p2, owner, mounted, session, sessionTracked, granted,
  epoch, dirty, runner, runEpoch, staleRunner, ops
>>

ActiveOwner ==
  IF p1 = "active" THEN "p1"
  ELSE IF p2 = "active" THEN "p2"
  ELSE "none"

SnapOf(m) == IF m THEN "snap_yes" ELSE "snap_no"

TypeOK ==
  /\ p1 \in {"pending", "standby", "active", "failed", "disposed"}
  /\ p2 \in {"unregistered", "standby", "pending", "active", "failed", "disposed"}
  /\ owner \in {"none", "p1", "p2"}
  /\ mounted \in BOOLEAN
  /\ session \in {"none", "live", "disposed"}
  /\ sessionTracked \in BOOLEAN
  /\ granted \in BOOLEAN
  /\ epoch \in 0..5
  /\ dirty \in BOOLEAN
  /\ runner \in {"idle", "snap_no", "snap_yes"}
  /\ runEpoch \in 0..5
  /\ staleRunner \in BOOLEAN
  /\ ops \in 0..2

Init ==
  /\ p1 = "pending"
  /\ p2 = "unregistered"
  /\ owner = "p1"
  /\ mounted = FALSE
  /\ session = "none"
  /\ sessionTracked = FALSE
  /\ granted = FALSE
  /\ epoch = 0
  /\ dirty = FALSE
  /\ runner = "idle"
  /\ runEpoch = 0
  /\ staleRunner = FALSE
  /\ ops = 0

\* Second plugin calls attachDshFsHostRuntime(ctx): joins registrations; claims role if vacant.
Plugin2Register ==
  /\ p2 = "unregistered"
  /\ IF owner = "none"
     THEN /\ p2' = "pending"
          /\ owner' = "p2"
     ELSE /\ p2' = "standby"
          /\ UNCHANGED owner
  /\ UNCHANGED <<p1, mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

InjectReadyP1 ==
  /\ p1 = "pending"
  /\ owner = "p1"
  /\ p1' = "active"
  /\ UNCHANGED <<p2, owner, mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

InjectReadyP2 ==
  /\ p2 = "pending"
  /\ owner = "p2"
  /\ p2' = "active"
  /\ UNCHANGED <<p1, owner, mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

\* Missing sandboxPolicy inside ctx.inject -> releaseRole('sandbox', reg, { markFailed: true }) -> electRole.
InjectFailedP1 ==
  /\ p1 = "pending"
  /\ owner = "p1"
  /\ p1' = "failed"
  /\ IF p2 = "standby"
     THEN /\ p2' = "pending"
          /\ owner' = "p2"
     ELSE /\ UNCHANGED p2
          /\ owner' = "none"
  /\ UNCHANGED <<mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

InjectFailedP2 ==
  /\ p2 = "pending"
  /\ owner = "p2"
  /\ p2' = "failed"
  /\ IF p1 = "standby"
     THEN /\ p1' = "pending"
          /\ owner' = "p1"
     ELSE /\ UNCHANGED p1
          /\ owner' = "none"
  /\ UNCHANGED <<mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

\* Plugin unloads before sandboxPolicy inject resolves -> releaseAll() -> releaseRole -> electRole.
DisposePendingP1 ==
  /\ p1 = "pending"
  /\ p1' = "disposed"
  /\ IF owner = "p1"
     THEN IF p2 = "standby"
          THEN /\ p2' = "pending"
               /\ owner' = "p2"
          ELSE /\ UNCHANGED p2
               /\ owner' = "none"
     ELSE UNCHANGED <<p2, owner>>
  /\ UNCHANGED <<mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

DisposePendingP2 ==
  /\ p2 = "pending"
  /\ p2' = "disposed"
  /\ IF owner = "p2"
     THEN IF p1 = "standby"
          THEN /\ p1' = "pending"
               /\ owner' = "p1"
          ELSE /\ UNCHANGED p1
               /\ owner' = "none"
     ELSE UNCHANGED <<p1, owner>>
  /\ UNCHANGED <<mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

DisposeStandbyP2 ==
  /\ p2 = "standby"
  /\ p2' = "disposed"
  /\ UNCHANGED <<p1, owner, mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, staleRunner, ops>>

\* Active owner unloads -> scope.effect disposes activeDisposers, clears liveSessions,
\* clears sandboxOwner, and calls electRole('sandbox', targetReg).
RuntimeDisposeP1 ==
  /\ p1 = "active"
  /\ p1' = "disposed"
  /\ granted' = FALSE
  /\ sessionTracked' = FALSE
  /\ epoch' = 0
  /\ dirty' = FALSE
  /\ runner' = "idle"
  /\ runEpoch' = 0
  /\ staleRunner' = (staleRunner \/ runner # "idle")
  /\ IF p2 = "standby"
     THEN /\ p2' = "pending"
          /\ owner' = "p2"
     ELSE /\ UNCHANGED p2
          /\ owner' = "none"
  /\ UNCHANGED <<mounted, session, ops>>

RuntimeDisposeP2 ==
  /\ p2 = "active"
  /\ p2' = "disposed"
  /\ granted' = FALSE
  /\ sessionTracked' = FALSE
  /\ epoch' = 0
  /\ dirty' = FALSE
  /\ runner' = "idle"
  /\ runEpoch' = 0
  /\ staleRunner' = (staleRunner \/ runner # "idle")
  /\ IF p1 = "standby"
     THEN /\ p1' = "pending"
          /\ owner' = "p1"
     ELSE /\ UNCHANGED p1
          /\ owner' = "none"
  /\ UNCHANGED <<mounted, session, ops>>

\* Disposed owner's in-flight reconcileSession resumes after await, sees local disposed = true, exits cleanly.
StaleRunnerExit ==
  /\ staleRunner
  /\ staleRunner' = FALSE
  /\ UNCHANGED <<p1, p2, owner, mounted, session, sessionTracked, granted, epoch, dirty, runner, runEpoch, ops>>

\* session/created, agent/created, or agent/pre-step reconciles session on the active owner.
SessionCreatedOrPreStep ==
  /\ ActiveOwner # "none"
  /\ session \in {"none", "live"}
  /\ ~sessionTracked
  /\ runner = "idle"
  /\ epoch < 5
  /\ session' = "live"
  /\ sessionTracked' = TRUE
  /\ epoch' = epoch + 1
  /\ dirty' = FALSE
  /\ runner' = SnapOf(mounted)
  /\ runEpoch' = epoch + 1
  /\ UNCHANGED <<p1, p2, owner, mounted, granted, staleRunner, ops>>

RegisterMount ==
  /\ (p1 \in {"pending", "standby", "active"} \/ p2 \in {"unregistered", "standby", "pending", "active"})
  /\ ~mounted
  /\ ops < 2
  /\ (ActiveOwner # "none" /\ session = "live" /\ sessionTracked) => epoch < 5
  /\ mounted' = TRUE
  /\ ops' = ops + 1
  /\ IF ActiveOwner # "none" /\ session = "live" /\ sessionTracked
     THEN /\ epoch' = epoch + 1
          /\ IF runner = "idle"
             THEN /\ dirty' = FALSE
                  /\ runner' = "snap_yes"
                  /\ runEpoch' = epoch + 1
             ELSE /\ dirty' = TRUE
                  /\ UNCHANGED <<runner, runEpoch>>
     ELSE UNCHANGED <<epoch, dirty, runner, runEpoch>>
  /\ UNCHANGED <<p1, p2, owner, session, sessionTracked, granted, staleRunner>>

UnregisterMount ==
  /\ (p1 \in {"pending", "standby", "active"} \/ p2 \in {"unregistered", "standby", "pending", "active"})
  /\ mounted
  /\ ops < 2
  /\ (ActiveOwner # "none" /\ session = "live" /\ sessionTracked) => epoch < 5
  /\ mounted' = FALSE
  /\ ops' = ops + 1
  /\ IF ActiveOwner # "none" /\ session = "live" /\ sessionTracked
     THEN /\ epoch' = epoch + 1
          /\ IF runner = "idle"
             THEN /\ dirty' = FALSE
                  /\ runner' = "snap_no"
                  /\ runEpoch' = epoch + 1
             ELSE /\ dirty' = TRUE
                  /\ UNCHANGED <<runner, runEpoch>>
     ELSE UNCHANGED <<epoch, dirty, runner, runEpoch>>
  /\ UNCHANGED <<p1, p2, owner, session, sessionTracked, granted, staleRunner>>

ReconcileStep ==
  /\ runner # "idle"
  /\ IF ActiveOwner = "none" \/ session # "live" \/ ~sessionTracked
     THEN /\ runner' = "idle"
          /\ runEpoch' = 0
          /\ dirty' = FALSE
          /\ UNCHANGED granted
     ELSE IF runEpoch # epoch
     THEN /\ UNCHANGED granted
          /\ IF dirty
             THEN /\ runEpoch' = epoch
                  /\ dirty' = FALSE
                  /\ runner' = SnapOf(mounted)
             ELSE /\ runner' = "idle"
                  /\ runEpoch' = 0
                  /\ UNCHANGED dirty
     ELSE /\ granted' = (runner = "snap_yes")
          /\ IF dirty
             THEN /\ runEpoch' = epoch
                  /\ dirty' = FALSE
                  /\ runner' = SnapOf(mounted)
             ELSE /\ runner' = "idle"
                  /\ runEpoch' = 0
                  /\ UNCHANGED dirty
  /\ UNCHANGED <<p1, p2, owner, mounted, session, sessionTracked, epoch, staleRunner, ops>>

SessionDisposed ==
  /\ ActiveOwner # "none"
  /\ session = "live"
  /\ session' = "disposed"
  /\ sessionTracked' = FALSE
  /\ granted' = FALSE
  /\ dirty' = FALSE
  /\ epoch' = IF epoch < 5 THEN epoch + 1 ELSE epoch
  /\ UNCHANGED <<p1, p2, owner, mounted, runner, runEpoch, staleRunner, ops>>

Done ==
  /\ p1 \in {"failed", "disposed"}
  /\ p2 \in {"unregistered", "failed", "disposed"}
  /\ runner = "idle"
  /\ ~staleRunner
  /\ UNCHANGED vars

Next ==
  \/ Plugin2Register
  \/ InjectReadyP1
  \/ InjectReadyP2
  \/ InjectFailedP1
  \/ InjectFailedP2
  \/ DisposePendingP1
  \/ DisposePendingP2
  \/ DisposeStandbyP2
  \/ RuntimeDisposeP1
  \/ RuntimeDisposeP2
  \/ StaleRunnerExit
  \/ SessionCreatedOrPreStep
  \/ RegisterMount
  \/ UnregisterMount
  \/ ReconcileStep
  \/ SessionDisposed
  \/ Done

Spec == Init /\ [][Next]_vars

\* --- Invariants ---

NoGrantWhenInactive ==
  (ActiveOwner = "none" \/ session # "live") => ~granted

NoLeakedOwnerAfterDispose ==
  /\ (p1 \in {"failed", "disposed"} => owner # "p1")
  /\ (p2 \in {"failed", "disposed"} => owner # "p2")
  /\ ((p1 \in {"failed", "disposed"} /\ p2 \in {"unregistered", "failed", "disposed"}) => owner = "none")

SingleOwnerAtMost ==
  ~(p1 \in {"pending", "active"} /\ p2 \in {"pending", "active"})

EligibleStandbyTakesOver ==
  owner = "none" => (p1 # "standby" /\ p2 # "standby")

SettledNoStaleGrant ==
  (ActiveOwner # "none" /\ session = "live" /\ sessionTracked /\ runner = "idle" /\ ~dirty /\ ~mounted) => ~granted

SettledAllActiveMountsGranted ==
  (ActiveOwner # "none" /\ session = "live" /\ sessionTracked /\ runner = "idle" /\ ~dirty /\ mounted) => granted

====
