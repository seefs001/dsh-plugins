---------------------------- MODULE GithubTtlCache ----------------------------
EXTENDS Integers
(*
 * Sync commit: eb046fa (TtlCache verified unchanged since 0df6a71)
 * Code-grounded model of TtlCache in packages/github-panel/lib/index.js.
 *
 * Models:
 * - generation counter incremented on clear()
 * - monotonic per-key write epoch (nextEpoch / keyEpoch) checked along with
 *   inflight.get(key) === promise before writing in .then(...)
 * - deletePrefix() clearing matching entries, inflight, and keyEpoch
 * - raw (throwing) promise stored in inflight so SWR background errors still
 *   propagate to coalesced strict non-SWR callers
 *)

VARIABLES
  cacheVal,             \* 0 = empty, 1 = older v1, 2 = newer v2
  cacheFresh,           \* BOOLEAN: Date.now() <= entry.expiresAt
  maxCommitted,         \* 0..2: highest data version ever committed to entries
  generation,           \* 0..1: this.generation (incremented on clear)
  nextEpoch,            \* 0..6: monotonic this.nextEpoch
  keyEpoch,             \* 0..6: this.keyEpoch.get(key) ?? 0
  f1State,              \* "idle" | "bg" | "norm" | "done"
  f1Gen,                \* 0..1: generation captured when f1 started
  f1Epoch,              \* 0..6: epoch captured when f1 started
  f2State,              \* "idle" | "inflight" | "done"
  f2Gen,                \* 0..1: generation captured when f2 started
  f2Epoch,              \* 0..6: epoch captured when f2 started
  inflightPtr,          \* "none" | "f1" | "f2"
  strictWaiter,         \* "none" | "waiting_f1" | "got_v1" | "got_stale_on_err" | "got_error" | "aborted"
  cleared,              \* BOOLEAN: clear() ran on plugin disposal
  prefixDeleted,        \* BOOLEAN: deletePrefix() ran while a fetch was active
  f2StartedAfterDelete  \* BOOLEAN: f2 started strictly after deletePrefix()

vars == <<
  cacheVal, cacheFresh, maxCommitted, generation, nextEpoch, keyEpoch,
  f1State, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch,
  inflightPtr, strictWaiter, cleared, prefixDeleted, f2StartedAfterDelete
>>

Init ==
  /\ cacheVal = 1
  /\ cacheFresh = FALSE
  /\ maxCommitted = 1
  /\ generation = 0
  /\ nextEpoch = 0
  /\ keyEpoch = 0
  /\ f1State = "idle"
  /\ f1Gen = 0
  /\ f1Epoch = 0
  /\ f2State = "idle"
  /\ f2Gen = 0
  /\ f2Epoch = 0
  /\ inflightPtr = "none"
  /\ strictWaiter = "none"
  /\ cleared = FALSE
  /\ prefixDeleted = FALSE
  /\ f2StartedAfterDelete = FALSE

StartSwrRevalidate ==
  /\ ~cleared
  /\ ~cacheFresh
  /\ cacheVal = 1
  /\ f1State = "idle"
  /\ inflightPtr = "none"
  /\ f1State' = "bg"
  /\ f1Gen' = generation
  /\ nextEpoch' = nextEpoch + 1
  /\ f1Epoch' = nextEpoch + 1
  /\ keyEpoch' = nextEpoch + 1
  /\ inflightPtr' = "f1"
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, f2State, f2Gen, f2Epoch, strictWaiter, cleared, prefixDeleted, f2StartedAfterDelete>>

StartNormalLoad ==
  /\ ~cleared
  /\ ~cacheFresh
  /\ f1State = "idle"
  /\ inflightPtr = "none"
  /\ f1State' = "norm"
  /\ f1Gen' = generation
  /\ nextEpoch' = nextEpoch + 1
  /\ f1Epoch' = nextEpoch + 1
  /\ keyEpoch' = nextEpoch + 1
  /\ inflightPtr' = "f1"
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, f2State, f2Gen, f2Epoch, strictWaiter, cleared, prefixDeleted, f2StartedAfterDelete>>

StrictCallerCoalesce ==
  /\ ~cleared
  /\ ~cacheFresh
  /\ strictWaiter = "none"
  /\ inflightPtr = "f1"
  /\ strictWaiter' = "waiting_f1"
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, nextEpoch, keyEpoch, f1State, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch, inflightPtr, cleared, prefixDeleted, f2StartedAfterDelete>>

AbortStrictCaller ==
  /\ strictWaiter = "waiting_f1"
  /\ strictWaiter' = "aborted"
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, nextEpoch, keyEpoch, f1State, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch, inflightPtr, cleared, prefixDeleted, f2StartedAfterDelete>>

StartForceRefresh ==
  /\ ~cleared
  /\ f2State = "idle"
  /\ f1State \in {"bg", "norm"}
  /\ f2State' = "inflight"
  /\ f2Gen' = generation
  /\ nextEpoch' = nextEpoch + 1
  /\ f2Epoch' = nextEpoch + 1
  /\ keyEpoch' = nextEpoch + 1
  /\ inflightPtr' = "f2"
  /\ f2StartedAfterDelete' = prefixDeleted
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, f1State, f1Gen, f1Epoch, strictWaiter, cleared, prefixDeleted>>

CompleteF1Success ==
  /\ f1State \in {"bg", "norm"}
  /\ f1State' = "done"
  /\ LET canWrite == (f1Gen = generation /\ f1Epoch = keyEpoch /\ inflightPtr = "f1")
     IN
     /\ IF canWrite THEN
          /\ cacheVal' = 1
          /\ cacheFresh' = TRUE
          /\ maxCommitted' = IF maxCommitted < 1 THEN 1 ELSE maxCommitted
          /\ nextEpoch' = nextEpoch + 1
          /\ keyEpoch' = nextEpoch + 1
        ELSE
          /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, nextEpoch>>
          /\ keyEpoch' = IF inflightPtr = "f1" /\ cacheVal = 0 THEN 0 ELSE keyEpoch
  /\ inflightPtr' = IF inflightPtr = "f1" THEN "none" ELSE inflightPtr
  /\ strictWaiter' = IF strictWaiter = "waiting_f1" THEN "got_v1" ELSE strictWaiter
  /\ UNCHANGED <<generation, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch, cleared, prefixDeleted, f2StartedAfterDelete>>

FailF1 ==
  /\ f1State \in {"bg", "norm"}
  /\ f1State' = "done"
  /\ inflightPtr' = IF inflightPtr = "f1" THEN "none" ELSE inflightPtr
  /\ keyEpoch' = IF inflightPtr = "f1" /\ cacheVal = 0 THEN 0 ELSE keyEpoch
  /\ strictWaiter' = IF strictWaiter = "waiting_f1" THEN "got_error" ELSE strictWaiter
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, nextEpoch, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch, cleared, prefixDeleted, f2StartedAfterDelete>>

CompleteForceRefresh ==
  /\ f2State = "inflight"
  /\ f2State' = "done"
  /\ LET canWrite == (f2Gen = generation /\ f2Epoch = keyEpoch /\ inflightPtr = "f2")
     IN
     /\ IF canWrite THEN
          /\ cacheVal' = 2
          /\ cacheFresh' = TRUE
          /\ maxCommitted' = 2
          /\ nextEpoch' = nextEpoch + 1
          /\ keyEpoch' = nextEpoch + 1
        ELSE
          /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, nextEpoch>>
          /\ keyEpoch' = IF inflightPtr = "f2" /\ cacheVal = 0 THEN 0 ELSE keyEpoch
  /\ inflightPtr' = IF inflightPtr = "f2" THEN "none" ELSE inflightPtr
  /\ UNCHANGED <<generation, f1State, f1Gen, f1Epoch, f2Gen, f2Epoch, strictWaiter, cleared, prefixDeleted, f2StartedAfterDelete>>

FailForceRefresh ==
  /\ f2State = "inflight"
  /\ f2State' = "done"
  /\ inflightPtr' = IF inflightPtr = "f2" THEN "none" ELSE inflightPtr
  /\ keyEpoch' = IF inflightPtr = "f2" /\ cacheVal = 0 THEN 0 ELSE keyEpoch
  /\ UNCHANGED <<cacheVal, cacheFresh, maxCommitted, generation, nextEpoch, f1State, f1Gen, f1Epoch, f2Gen, f2Epoch, strictWaiter, cleared, prefixDeleted, f2StartedAfterDelete>>

DeletePrefix ==
  /\ ~cleared
  /\ ~prefixDeleted
  /\ (f1State \in {"bg", "norm"} \/ f2State = "inflight")
  /\ prefixDeleted' = TRUE
  /\ cacheVal' = 0
  /\ cacheFresh' = FALSE
  /\ inflightPtr' = "none"
  /\ keyEpoch' = 0
  /\ f2StartedAfterDelete' = FALSE
  /\ UNCHANGED <<maxCommitted, generation, nextEpoch, f1State, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch, strictWaiter, cleared>>

ClearCache ==
  /\ ~cleared
  /\ (f1State \in {"bg", "norm"} \/ f2State = "inflight")
  /\ cleared' = TRUE
  /\ generation' = generation + 1
  /\ cacheVal' = 0
  /\ cacheFresh' = FALSE
  /\ inflightPtr' = "none"
  /\ keyEpoch' = 0
  /\ UNCHANGED <<maxCommitted, nextEpoch, f1State, f1Gen, f1Epoch, f2State, f2Gen, f2Epoch, strictWaiter, prefixDeleted, f2StartedAfterDelete>>

Done ==
  /\ f1State \in {"idle", "done"}
  /\ f2State \in {"idle", "done"}
  /\ strictWaiter /= "waiting_f1"
  /\ (f1State = "done" \/ cleared)
  /\ UNCHANGED vars

Next ==
  \/ StartSwrRevalidate
  \/ StartNormalLoad
  \/ StrictCallerCoalesce
  \/ AbortStrictCaller
  \/ StartForceRefresh
  \/ CompleteF1Success
  \/ FailF1
  \/ CompleteForceRefresh
  \/ FailForceRefresh
  \/ DeletePrefix
  \/ ClearCache
  \/ Done

Spec == Init /\ [][Next]_vars

\* --- Safety Invariants ---

NoStaleOverwrite ==
  cacheVal = 0 \/ cacheVal >= maxCommitted

StrictCallerNeverGetsStaleOnError ==
  strictWaiter /= "got_stale_on_err"

ClearedCacheStaysEmpty ==
  cleared => cacheVal = 0

DeletedPrefixNotResurrected ==
  (prefixDeleted /\ ~(f2StartedAfterDelete /\ f2State = "done")) => cacheVal = 0

InflightPointerMatchesActive ==
  /\ (inflightPtr = "f1" => f1State \in {"bg", "norm"})
  /\ (inflightPtr = "f2" => f2State = "inflight")

===============================================================================
