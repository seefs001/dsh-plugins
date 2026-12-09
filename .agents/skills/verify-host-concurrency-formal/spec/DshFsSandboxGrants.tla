---- MODULE DshFsSandboxGrants ----
(*
  Models FIXED attachDshFsHostRuntime sandboxPolicy writable-root grant
  reconciliation and owner-token lifecycle in packages/*/lib/dsh-fs.js:
  - NoLeakedOwnerAfterDispose fix:
      ctx.effect registers owner cleanup directly on ctx before ctx.inject,
      so DisposePending releases sandboxOwner (and skills/guard/sseOwner).
  - SettledNoStaleGrant & SettledAllActiveMountsGranted fix:
      Per-session reconcileStateBySession ({ running, dirty, epoch }) serializes
      reconciliation per session with a dirty coalescing loop and epoch checks
      after every await before applying grant diffs.
*)

EXTENDS Integers

VARIABLES
  runtime,   \* "pending" | "active" | "disposed"
  owner,     \* "none" | "claimed" (bus.hostRuntime.sandboxOwner)
  mounted,   \* BOOLEAN: whether global-rw mount M is currently registered in bus.mounts
  session,   \* "none" | "live" | "disposed"
  granted,   \* BOOLEAN: whether M currently has an active registerWritableRoot grant for session
  epoch,     \* 0..5: per-session reconcile epoch
  dirty,     \* BOOLEAN: whether another reconcile pass is queued on the active runner
  runner,    \* "idle" | "snap_no" | "snap_yes": single per-session active runner snapshot
  runEpoch,  \* 0..5: epoch captured at the start of the active runner's current iteration
  ops        \* 0..3: bounded mount toggle count

vars == <<runtime, owner, mounted, session, granted, epoch, dirty, runner, runEpoch, ops>>

SnapOf(m) == IF m THEN "snap_yes" ELSE "snap_no"

TypeOK ==
  /\ runtime \in {"pending", "active", "disposed"}
  /\ owner \in {"none", "claimed"}
  /\ mounted \in BOOLEAN
  /\ session \in {"none", "live", "disposed"}
  /\ granted \in BOOLEAN
  /\ epoch \in 0..5
  /\ dirty \in BOOLEAN
  /\ runner \in {"idle", "snap_no", "snap_yes"}
  /\ runEpoch \in 0..5
  /\ ops \in 0..3

Init ==
  /\ runtime = "pending"
  /\ owner = "claimed"
  /\ mounted = FALSE
  /\ session = "none"
  /\ granted = FALSE
  /\ epoch = 0
  /\ dirty = FALSE
  /\ runner = "idle"
  /\ runEpoch = 0
  /\ ops = 0

InjectReady ==
  /\ runtime = "pending"
  /\ runtime' = "active"
  /\ UNCHANGED <<owner, mounted, session, granted, epoch, dirty, runner, runEpoch, ops>>

DisposePending ==
  /\ runtime = "pending"
  /\ runtime' = "disposed"
  /\ owner' = "none"
  /\ UNCHANGED <<mounted, session, granted, epoch, dirty, runner, runEpoch, ops>>

SessionCreated ==
  /\ runtime = "active"
  /\ session = "none"
  /\ runner = "idle"
  /\ epoch < 5
  /\ session' = "live"
  /\ epoch' = epoch + 1
  /\ dirty' = FALSE
  /\ runner' = SnapOf(mounted)
  /\ runEpoch' = epoch + 1
  /\ UNCHANGED <<runtime, owner, mounted, granted, ops>>

RegisterMount ==
  /\ runtime # "disposed"
  /\ ~mounted
  /\ ops < 3
  /\ (runtime = "active" /\ session = "live") => epoch < 5
  /\ mounted' = TRUE
  /\ ops' = ops + 1
  /\ IF runtime = "active" /\ session = "live"
     THEN /\ epoch' = epoch + 1
          /\ IF runner = "idle"
             THEN /\ dirty' = FALSE
                  /\ runner' = "snap_yes"
                  /\ runEpoch' = epoch + 1
             ELSE /\ dirty' = TRUE
                  /\ UNCHANGED <<runner, runEpoch>>
     ELSE UNCHANGED <<epoch, dirty, runner, runEpoch>>
  /\ UNCHANGED <<runtime, owner, session, granted>>

UnregisterMount ==
  /\ runtime # "disposed"
  /\ mounted
  /\ ops < 3
  /\ (runtime = "active" /\ session = "live") => epoch < 5
  /\ mounted' = FALSE
  /\ ops' = ops + 1
  /\ IF runtime = "active" /\ session = "live"
     THEN /\ epoch' = epoch + 1
          /\ IF runner = "idle"
             THEN /\ dirty' = FALSE
                  /\ runner' = "snap_no"
                  /\ runEpoch' = epoch + 1
             ELSE /\ dirty' = TRUE
                  /\ UNCHANGED <<runner, runEpoch>>
     ELSE UNCHANGED <<epoch, dirty, runner, runEpoch>>
  /\ UNCHANGED <<runtime, owner, session, granted>>

ReconcileStep ==
  /\ runner # "idle"
  /\ IF runtime # "active" \/ session # "live"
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
  /\ UNCHANGED <<runtime, owner, mounted, session, epoch, ops>>

SessionDisposed ==
  /\ runtime = "active"
  /\ session = "live"
  /\ session' = "disposed"
  /\ granted' = FALSE
  /\ dirty' = FALSE
  /\ epoch' = IF epoch < 5 THEN epoch + 1 ELSE epoch
  /\ UNCHANGED <<runtime, owner, mounted, runner, runEpoch, ops>>

RuntimeDispose ==
  /\ runtime = "active"
  /\ runtime' = "disposed"
  /\ granted' = FALSE
  /\ owner' = "none"
  /\ dirty' = FALSE
  /\ UNCHANGED <<mounted, session, epoch, runner, runEpoch, ops>>

Done ==
  /\ runtime = "disposed"
  /\ runner = "idle"
  /\ UNCHANGED vars

Next ==
  \/ InjectReady
  \/ DisposePending
  \/ SessionCreated
  \/ RegisterMount
  \/ UnregisterMount
  \/ ReconcileStep
  \/ SessionDisposed
  \/ RuntimeDispose
  \/ Done

Spec == Init /\ [][Next]_vars

\* --- Invariants ---

NoGrantWhenInactive ==
  (runtime # "active" \/ session # "live") => ~granted

NoLeakedOwnerAfterDispose ==
  (runtime = "disposed") => (owner = "none")

SettledNoStaleGrant ==
  (runtime = "active" /\ session = "live" /\ runner = "idle" /\ ~dirty /\ ~mounted) => ~granted

SettledAllActiveMountsGranted ==
  (runtime = "active" /\ session = "live" /\ runner = "idle" /\ ~dirty /\ mounted) => granted

====
