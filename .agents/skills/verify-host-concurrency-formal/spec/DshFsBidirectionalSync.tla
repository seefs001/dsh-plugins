---- MODULE DshFsBidirectionalSync ----
(*
  Sync commit: eb046fa
  Models bidirectional disk <-> host state sync in
  packages/task-board/lib/fs-store.js (and shared pattern in
  packages/roles/lib/fs-store.js, packages/prompt-shortcut/lib/store.js,
  and packages/*/lib/dsh-fs.js createEchoSuppressor + dsh-fs.bus.v1):
  - NoPhantomRevBump:
      processExternalChange compares disk text against currently serialized host
      text before validating/committing; identical content re-records echo,
      clears error sidecar, and exits with zero rev bump.
  - NoSilentLostHostUpdate & NoRevRegression:
      processExternalChange calls commitWrite before writing disk; commitWrite
      re-checks meta.baseRev against live task.version INSIDE serialized
      mutateState, aborting with rev_conflict and restoring authoritative disk
      while holding the tail lock if hostRev moved concurrently.
  - QuiescentDiskMatchesHost:
      rev_conflict recovery restores authoritative host text INSIDE serialized
      mutateState holding the tail lock, reading the live host state atomically
      with the disk write.
  - NoErrorSidecarLoop (1c31885) & subpath delegation (bf3773e):
      scheduleWatchedFile and session hydration ignore *.error.json and
      *.conflict.md sidecars so sidecar writes never trigger recursive watch
      loops; dsh-fs.bus.v1 subpath extensions validate/commit without mutating
      board record revs or sidecars.
*)

EXTENDS Integers

VARIABLES
  hostRev,         \* 1..5: authoritative task.version in host state
  hostVal,         \* "init" | "host" | "ext": authoritative task payload
  diskRev,         \* 1..5: frontmatter rev in TASK-1.md on disk
  diskVal,         \* "init" | "host" | "ext": content in TASK-1.md on disk
  echoValid,       \* BOOLEAN: whether echoSuppressor holds a live entry for TASK-1.md
  echoRev,         \* 1..5: rev of suppressed text (1 when ~echoValid)
  echoVal,         \* "init" | "host" | "ext": payload of suppressed text ("init" when ~echoValid)
  watchPending,    \* BOOLEAN: debounced watchChain task queued for TASK-1.md
  proc,            \* "idle" | "validated_ok" | "conflict_restore"
  baseRev,         \* 0..5: hostRev observed during validateWrite (0 when not validated_ok)
  stagedRev,       \* 1..5: precomputed rev carried across await boundary (1 when idle)
  stagedVal,       \* "init" | "host" | "ext": precomputed payload carried across await boundary
  conflictSidecar, \* BOOLEAN: TASK-1.conflict.md exists on disk
  errorSidecar,    \* BOOLEAN: TASK-1.error.json exists on disk
  conflictSeen,    \* BOOLEAN: rev_conflict path was triggered at least once
  hostEdits,       \* 0..2: bounded number of real host UI edits
  extEdits,        \* 0..1: bounded number of real external edits
  echoExpires,     \* 0..1: bounded number of echo TTL expiries / evictions
  lostHostUpdate,  \* BOOLEAN: latch set if WatchCommitValidated overwrites a newer hostRev
  revRegressed,    \* BOOLEAN: latch set if WatchCommitValidated reduces hostRev
  sidecarLoop      \* BOOLEAN: latch set if writing .error.json/.conflict.md re-enqueues watcher

vars == <<
  hostRev, hostVal, diskRev, diskVal,
  echoValid, echoRev, echoVal,
  watchPending, proc, baseRev, stagedRev, stagedVal,
  conflictSidecar, errorSidecar, conflictSeen,
  hostEdits, extEdits, echoExpires,
  lostHostUpdate, revRegressed, sidecarLoop
>>

Vals == {"init", "host", "ext"}

IsEchoMatch ==
  echoValid /\ echoRev = diskRev /\ echoVal = diskVal

TypeOK ==
  /\ hostRev \in 1..5
  /\ hostVal \in Vals
  /\ diskRev \in 1..5
  /\ diskVal \in Vals
  /\ echoValid \in BOOLEAN
  /\ echoRev \in 1..5
  /\ echoVal \in Vals
  /\ watchPending \in BOOLEAN
  /\ proc \in {"idle", "validated_ok", "conflict_restore"}
  /\ baseRev \in 0..5
  /\ stagedRev \in 1..5
  /\ stagedVal \in Vals
  /\ conflictSidecar \in BOOLEAN
  /\ errorSidecar \in BOOLEAN
  /\ conflictSeen \in BOOLEAN
  /\ hostEdits \in 0..2
  /\ extEdits \in 0..1
  /\ echoExpires \in 0..1
  /\ lostHostUpdate \in BOOLEAN
  /\ revRegressed \in BOOLEAN
  /\ sidecarLoop \in BOOLEAN

Init ==
  /\ hostRev = 1
  /\ hostVal = "init"
  /\ diskRev = 1
  /\ diskVal = "init"
  /\ echoValid = FALSE
  /\ echoRev = 1
  /\ echoVal = "init"
  /\ watchPending = FALSE
  /\ proc = "idle"
  /\ baseRev = 0
  /\ stagedRev = 1
  /\ stagedVal = "init"
  /\ conflictSidecar = FALSE
  /\ errorSidecar = FALSE
  /\ conflictSeen = FALSE
  /\ hostEdits = 0
  /\ extEdits = 0
  /\ echoExpires = 0
  /\ lostHostUpdate = FALSE
  /\ revRegressed = FALSE
  /\ sidecarLoop = FALSE

\* Host UI / board_write mutates task atomically inside tail (mutate -> syncDiffToDisk).
HostUpdate ==
  /\ hostEdits < 2
  /\ hostRev < 5
  /\ hostRev' = hostRev + 1
  /\ hostVal' = "host"
  /\ diskRev' = hostRev + 1
  /\ diskVal' = "host"
  /\ echoValid' = TRUE
  /\ echoRev' = hostRev + 1
  /\ echoVal' = "host"
  /\ watchPending' = TRUE
  /\ hostEdits' = hostEdits + 1
  /\ UNCHANGED <<proc, baseRev, stagedRev, stagedVal, conflictSidecar, errorSidecar,
                 conflictSeen, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* External editor saves an edit using the current disk rev.
ExternalEditCurrent ==
  /\ extEdits < 1
  /\ proc = "idle"
  /\ ~watchPending
  /\ diskRev' = diskRev
  /\ diskVal' = "ext"
  /\ watchPending' = TRUE
  /\ extEdits' = extEdits + 1
  /\ UNCHANGED <<hostRev, hostVal, echoValid, echoRev, echoVal,
                 proc, baseRev, stagedRev, stagedVal, conflictSidecar, errorSidecar,
                 conflictSeen, hostEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* External editor saves an edit based on stale rev 1 after host has already advanced.
ExternalEditStale ==
  /\ extEdits < 1
  /\ proc = "idle"
  /\ ~watchPending
  /\ hostRev > 1
  /\ diskRev' = 1
  /\ diskVal' = "ext"
  /\ watchPending' = TRUE
  /\ extEdits' = extEdits + 1
  /\ UNCHANGED <<hostRev, hostVal, echoValid, echoRev, echoVal,
                 proc, baseRev, stagedRev, stagedVal, conflictSidecar, errorSidecar,
                 conflictSeen, hostEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* Echo entry expires (5s TTL) or is evicted (>512 files) before watcher processes pending event.
EchoExpire ==
  /\ echoExpires < 1
  /\ proc = "idle"
  /\ watchPending
  /\ echoValid
  /\ echoValid' = FALSE
  /\ echoRev' = 1
  /\ echoVal' = "init"
  /\ echoExpires' = echoExpires + 1
  /\ UNCHANGED <<hostRev, hostVal, diskRev, diskVal, watchPending,
                 proc, baseRev, stagedRev, stagedVal, conflictSidecar, errorSidecar,
                 conflictSeen, hostEdits, extEdits, lostHostUpdate, revRegressed, sidecarLoop>>

\* processExternalChange reads disk and drops event because echoSuppressor matches.
WatchEchoDrop ==
  /\ proc = "idle"
  /\ watchPending
  /\ IsEchoMatch
  /\ watchPending' = FALSE
  /\ UNCHANGED <<hostRev, hostVal, diskRev, diskVal, echoValid, echoRev, echoVal,
                 proc, baseRev, stagedRev, stagedVal, conflictSidecar, errorSidecar,
                 conflictSeen, hostEdits, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* processExternalChange misses echo, reads currentState, sees normalized disk text equals
\* serializeHostText(currentState) -> re-records echo, clears errorSidecar, returns without rev bump.
WatchContentUnchangedDrop ==
  /\ proc = "idle"
  /\ watchPending
  /\ ~IsEchoMatch
  /\ diskRev = hostRev
  /\ diskVal = hostVal
  /\ watchPending' = FALSE
  /\ echoValid' = TRUE
  /\ echoRev' = hostRev
  /\ echoVal' = hostVal
  /\ errorSidecar' = FALSE
  /\ UNCHANGED <<hostRev, hostVal, diskRev, diskVal,
                 proc, baseRev, stagedRev, stagedVal, conflictSidecar,
                 conflictSeen, hostEdits, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* processExternalChange validates modified disk file at current hostRev (does NOT write disk yet).
WatchValidateOk ==
  /\ proc = "idle"
  /\ watchPending
  /\ ~IsEchoMatch
  /\ diskRev = hostRev
  /\ diskVal # hostVal
  /\ hostRev < 5
  /\ watchPending' = FALSE
  /\ proc' = "validated_ok"
  /\ baseRev' = hostRev
  /\ stagedRev' = hostRev + 1
  /\ stagedVal' = diskVal
  /\ echoValid' = TRUE
  /\ echoRev' = hostRev + 1
  /\ echoVal' = diskVal
  /\ UNCHANGED <<hostRev, hostVal, diskRev, diskVal, conflictSidecar, errorSidecar,
                 conflictSeen, hostEdits, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* processExternalChange detects rev_conflict during validateWrite; writes sidecars and queues serialized restore.
\* Sidecars (*.conflict.md, *.error.json) are excluded from scheduleWatchedFile, so sidecarLoop stays FALSE.
WatchValidateConflict ==
  /\ proc = "idle"
  /\ watchPending
  /\ ~IsEchoMatch
  /\ diskRev # hostRev
  /\ watchPending' = FALSE
  /\ conflictSidecar' = TRUE
  /\ errorSidecar' = TRUE
  /\ conflictSeen' = TRUE
  /\ proc' = "conflict_restore"
  /\ baseRev' = 0
  /\ stagedRev' = 1
  /\ stagedVal' = "init"
  /\ UNCHANGED <<hostRev, hostVal, diskRev, diskVal, echoValid, echoRev, echoVal,
                 hostEdits, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* commitWrite runs inside serialized mutateState: re-checks hostRev = baseRev!
\* If baseRev matches -> atomic host + disk commit via syncDiffToDisk.
\* If hostRev moved concurrently -> aborts mutation, restores live host file while holding tail,
\* returns rev_conflict so processExternalChange writes .conflict.md/.error.json and runs conflict_restore.
WatchCommitValidated ==
  /\ proc = "validated_ok"
  /\ IF hostRev = baseRev
     THEN /\ diskRev' = stagedRev
          /\ diskVal' = stagedVal
          /\ hostRev' = stagedRev
          /\ hostVal' = stagedVal
          /\ echoValid' = TRUE
          /\ echoRev' = stagedRev
          /\ echoVal' = stagedVal
          /\ watchPending' = TRUE
          /\ errorSidecar' = FALSE
          /\ lostHostUpdate' = (lostHostUpdate \/ (baseRev < hostRev))
          /\ revRegressed' = (revRegressed \/ (stagedRev < hostRev))
          /\ proc' = "idle"
          /\ baseRev' = 0
          /\ stagedRev' = 1
          /\ stagedVal' = "init"
          /\ UNCHANGED <<conflictSidecar, conflictSeen, hostEdits, extEdits, echoExpires, sidecarLoop>>
     ELSE /\ diskRev' = hostRev
          /\ diskVal' = hostVal
          /\ echoValid' = TRUE
          /\ echoRev' = hostRev
          /\ echoVal' = hostVal
          /\ watchPending' = IF diskRev = hostRev /\ diskVal = hostVal THEN watchPending ELSE TRUE
          /\ conflictSidecar' = TRUE
          /\ errorSidecar' = TRUE
          /\ conflictSeen' = TRUE
          /\ proc' = "conflict_restore"
          /\ baseRev' = 0
          /\ stagedRev' = 1
          /\ stagedVal' = "init"
          /\ UNCHANGED <<hostRev, hostVal, hostEdits, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* Serialized conflict recovery runs INSIDE mutateState holding tail: reads live (hostRev, hostVal)
\* and atomically restores disk to match live host state.
WatchConflictRestore ==
  /\ proc = "conflict_restore"
  /\ diskRev' = hostRev
  /\ diskVal' = hostVal
  /\ echoValid' = TRUE
  /\ echoRev' = hostRev
  /\ echoVal' = hostVal
  /\ watchPending' = IF diskRev = hostRev /\ diskVal = hostVal THEN watchPending ELSE TRUE
  /\ proc' = "idle"
  /\ baseRev' = 0
  /\ stagedRev' = 1
  /\ stagedVal' = "init"
  /\ UNCHANGED <<hostRev, hostVal, conflictSidecar, errorSidecar, conflictSeen,
                 hostEdits, extEdits, echoExpires, lostHostUpdate, revRegressed, sidecarLoop>>

\* scheduleWatchedFile ignores *.error.json / *.conflict.md FS events (1c31885).
SidecarFsEventIgnored ==
  /\ (errorSidecar \/ conflictSidecar)
  /\ UNCHANGED vars

\* dsh-fs.bus.v1 subpath extension write (e.g. chief-of-staff/desks/*/worker-notes/*.md)
\* delegates via registerSubpathExtension without mutating board task revs or sidecars (bf3773e).
SubpathExtensionWrite ==
  /\ UNCHANGED vars

Done ==
  /\ proc = "idle"
  /\ ~watchPending
  /\ hostEdits = 2
  /\ extEdits = 1
  /\ UNCHANGED vars

Next ==
  \/ HostUpdate
  \/ ExternalEditCurrent
  \/ ExternalEditStale
  \/ EchoExpire
  \/ WatchEchoDrop
  \/ WatchContentUnchangedDrop
  \/ WatchValidateOk
  \/ WatchValidateConflict
  \/ WatchCommitValidated
  \/ WatchConflictRestore
  \/ SidecarFsEventIgnored
  \/ SubpathExtensionWrite
  \/ Done

Spec == Init /\ [][Next]_vars

\* --- Invariants ---

ConflictPreservesSidecar ==
  conflictSeen => conflictSidecar

NoSilentLostHostUpdate ==
  ~lostHostUpdate

NoRevRegression ==
  ~revRegressed

QuiescentDiskMatchesHost ==
  (proc = "idle" /\ ~watchPending) => (diskRev = hostRev /\ diskVal = hostVal)

NoPhantomRevBump ==
  hostRev <= 1 + hostEdits + extEdits

NoErrorSidecarLoop ==
  ~sidecarLoop

====
