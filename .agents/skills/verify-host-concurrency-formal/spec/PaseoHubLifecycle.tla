---------------------- MODULE PaseoHubLifecycle ----------------------
EXTENDS FiniteSets, Integers

(*
 * Sync commit: eb046fa
 * Code-grounded TLA+ model of packages/paseo-hub/lib/{connector,bridge,store,http}.js:
 *   1. Connector daemon WS lifecycle (connector.js):
 *      - disconnect() sets this.disconnecting = TRUE in try/finally, bumps generation,
 *        closes old socket/bridge synchronously, awaits revokeDaemon(), clears credentials &
 *        relationship, then bumps generation again, clears retry timers, closes this.socket,
 *        calls dropBridge(), and sets state = "not_connected".
 *      - reconnectNow() rejects while this.disconnecting or this.relationship === null.
 *      - scheduleReconnect() no-ops while this.disconnecting or this.relationship === null.
 *      - openDaemonSocket try/catch guards secret() rejection / synchronous socket throw
 *        with generation / stopped / disconnecting / relationship checks before dropBridge
 *        and scheduleReconnect (8ce3dd7).
 *      - openDaemonSocket connected callback verifies
 *        generation = this.generation /\ ~stopped /\ ~disconnecting /\ relationship # null
 *        (closing stale sockets immediately).
 *   2. HubBridge idempotent create_agent_request + RunStore dual-map (connector.js, bridge.js, store.js):
 *      - pendingCreates lives on Connector and is passed into every HubBridge instance so
 *        an in-flight create survives WS disconnect/reconnect.
 *      - Retry on HubBridge #2 while pendingCreates[K] is in flight awaits that same promise
 *        (c2 = "awaiting") instead of spawning s2 or prematurely acknowledging s1.
 *      - When c1 finishes configuring, c1 resolves and both bridges can acknowledge s1 (only the
 *        open bridge emits). If c1 fails during creating/configuring, c1 archives s1 (if live),
 *        calls store.remove(K, { expectedSessionId: s1, restore: existing }), and rejects;
 *        RunStore restores any prior dead record s0 atomically under keyLocks without leaving
 *        stale index entries (d8090e6/8ce3dd7); c2 receives create_failed and never acknowledges s1.
 *      - A subsequent retry after c1 rolled back (c1 = "failed") cleanly spawns s2.
 *      - RunStore serializes put/update/remove per key (keyLocks), deletes any displaced
 *        old.sessionId from index in writeLocked, and enforces expectedSessionId on remove().
 *)

VARIABLES
  relPresent,    \* Connector.relationship !== null
  disconnecting, \* Connector.disconnecting flag
  connState,     \* Connector.state: "connected" | "reconnecting" | "not_connected"
  gen,           \* Connector.generation
  sockGen,       \* captured generation of active socket (0 = none)
  sockState,     \* active socket state: "none" | "opening" | "open"
  bridgeEpoch,   \* live open HubBridge epoch: 0 (none/closed) | 1 | 2
  disconnectPc,  \* Connector.disconnect() pc: "idle" | "revoking" | "done"
  reconnected,   \* bound: TRUE once epoch 2 connect has been initiated
  c1,            \* Bridge #1 createSession(K) pc: "idle" | "creating" | "configuring" | "done" | "failed"
  c2,            \* Bridge #2 retry create(K) pc: "idle" | "awaiting" | "creating" | "done" | "failed"
  priorRecord,   \* BOOLEAN: whether a dead prior record s0 existed in RunStore for key K
  tableKey,      \* RunStore.table.get(K): "none" | "s0" | "s1" | "s2"
  indexSet,      \* domain of RunStore.index
  liveAgents,    \* unarchived live DSH sessions in ctx.agents
  acked          \* session IDs acknowledged via agent_created

vars == <<
  relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch,
  disconnectPc, reconnected, c1, c2, priorRecord, tableKey, indexSet, liveAgents, acked
>>

Sessions == {"s0", "s1", "s2"}

Init ==
  /\ relPresent = TRUE
  /\ disconnecting = FALSE
  /\ connState = "connected"
  /\ gen = 1
  /\ sockGen = 1
  /\ sockState = "open"
  /\ bridgeEpoch = 1
  /\ disconnectPc = "idle"
  /\ reconnected = FALSE
  /\ c1 = "idle"
  /\ c2 = "idle"
  /\ priorRecord \in BOOLEAN
  /\ tableKey = IF priorRecord THEN "s0" ELSE "none"
  /\ indexSet = IF priorRecord THEN {"s0"} ELSE {}
  /\ liveAgents = {}
  /\ acked = {}

-----------------------------------------------------------------------------
(* Connector.disconnect() with disconnecting guard and late socket open *)

\* Operator starts disconnect(): sets disconnecting = TRUE, bumps gen, closes socket/bridge.
\* Also permitted while a reconnect socket is already opening (sockState = "opening"), modeling
\* a pre-disconnect connecting socket whose late 'open' may arrive during/after disconnect.
DisconnectStart ==
  /\ disconnectPc = "idle"
  /\ ~disconnecting
  /\ relPresent = TRUE
  /\ c1 = "idle"
  /\ c2 = "idle"
  /\ disconnecting' = TRUE
  /\ gen' = gen + 1
  /\ IF sockState = "open" THEN
       /\ sockGen' = 0
       /\ sockState' = "none"
     ELSE
       UNCHANGED <<sockGen, sockState>>
  /\ bridgeEpoch' = 0
  /\ disconnectPc' = "revoking"
  /\ UNCHANGED <<relPresent, connState, reconnected, c1, c2, priorRecord, tableKey, indexSet, liveAgents, acked>>

\* Operator attempts reconnectNow() while disconnect() is in flight -> throws Error, state unchanged!
ReconnectNowBlocked ==
  /\ disconnectPc = "revoking"
  /\ disconnecting = TRUE
  /\ UNCHANGED vars

\* disconnect() finishes: clears credentials & relationship, bumps gen again, closes socket/bridge,
\* sets state = "not_connected", and clears disconnecting in finally.
DisconnectFinish ==
  /\ disconnectPc = "revoking"
  /\ relPresent' = FALSE
  /\ disconnecting' = FALSE
  /\ gen' = gen + 1
  /\ sockGen' = 0
  /\ sockState' = "none"
  /\ bridgeEpoch' = 0
  /\ connState' = "not_connected"
  /\ disconnectPc' = "done"
  /\ UNCHANGED <<reconnected, c1, c2, priorRecord, tableKey, indexSet, liveAgents, acked>>

-----------------------------------------------------------------------------
(* Connector WS drop + reconnect *)

WsDropAndRetry ==
  /\ bridgeEpoch = 1
  /\ sockState = "open"
  /\ ~disconnecting
  /\ relPresent = TRUE
  /\ disconnectPc = "idle"
  /\ ~reconnected
  /\ gen' = gen + 1
  /\ sockGen' = gen + 1
  /\ sockState' = "opening"
  /\ bridgeEpoch' = 0
  /\ connState' = "reconnecting"
  /\ reconnected' = TRUE
  /\ UNCHANGED <<relPresent, disconnecting, disconnectPc, c1, c2, priorRecord, tableKey, indexSet, liveAgents, acked>>

\* Socket #2 emits 'open' -> connected callback checks:
\*   generation = this.generation /\ ~stopped /\ ~disconnecting /\ relPresent
\* Otherwise closes stale socket immediately.
Socket2Open ==
  /\ sockState = "opening"
  /\ IF sockGen = gen /\ relPresent /\ ~disconnecting THEN
       /\ sockState' = "open"
       /\ bridgeEpoch' = 2
       /\ connState' = "connected"
       /\ UNCHANGED <<sockGen>>
     ELSE
       /\ sockState' = "none"
       /\ sockGen' = 0
       /\ UNCHANGED <<bridgeEpoch, connState>>
  /\ UNCHANGED <<relPresent, disconnecting, gen, disconnectPc, reconnected, c1, c2, priorRecord, tableKey, indexSet, liveAgents, acked>>

\* connector.js try/catch around await this.secret() / openDaemonSocket():
\* guards generation / stopped / disconnecting / relationship before dropping bridge & scheduling reconnect.
ConnectTryCatchFail ==
  /\ sockState = "opening"
  /\ sockState' = "none"
  /\ sockGen' = 0
  /\ IF sockGen = gen /\ relPresent /\ ~disconnecting THEN
       /\ bridgeEpoch' = 0
       /\ connState' = "reconnecting"
     ELSE
       UNCHANGED <<bridgeEpoch, connState>>
  /\ UNCHANGED <<relPresent, disconnecting, gen, disconnectPc, reconnected, c1, c2, priorRecord, tableKey, indexSet, liveAgents, acked>>

-----------------------------------------------------------------------------
(* HubBridge #1 create_agent_request(K) -> s1 with shared Connector.pendingCreates *)

Create1Put ==
  /\ bridgeEpoch = 1
  /\ c1 = "idle"
  /\ disconnectPc = "idle"
  /\ tableKey' = "s1"
  /\ indexSet' = (indexSet \ (IF tableKey # "none" /\ tableKey # "s1" THEN {tableKey} ELSE {})) \cup {"s1"}
  /\ c1' = "creating"
  /\ UNCHANGED <<relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch, disconnectPc, reconnected, c2, priorRecord, liveAgents, acked>>

Create1SessionLive ==
  /\ c1 = "creating"
  /\ liveAgents' = liveAgents \cup {"s1"}
  /\ c1' = "configuring"
  /\ UNCHANGED <<relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch, disconnectPc, reconnected, c2, priorRecord, tableKey, indexSet, acked>>

\* Bridge #1 finishes createSession(s1): resolves pendingCreates[K] -> s1.
\* Bridge #1 emits ack iff bridgeEpoch = 1. If Bridge #2 was awaiting pendingCreates[K],
\* Bridge #2 now resolves and emits ack iff bridgeEpoch = 2.
Create1Finish ==
  /\ c1 = "configuring"
  /\ c1' = "done"
  /\ c2' = IF c2 = "awaiting" THEN "done" ELSE c2
  /\ acked' =
       IF bridgeEpoch = 1 \/ (c2 = "awaiting" /\ bridgeEpoch = 2)
       THEN acked \cup {"s1"}
       ELSE acked
  /\ UNCHANGED <<relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch, disconnectPc, reconnected, priorRecord, tableKey, indexSet, liveAgents>>

\* Bridge #1 fails during creating or configuring and rolls back:
\*   - archives s1 if ownsSession (configuring)
\*   - calls store.remove(K, { expectedSessionId: s1, restore: existing })
\*   - if priorRecord existed, atomically restores s0 into tableKey & indexSet while removing s1
\*   - rejects pendingCreates[K], so any awaiting Bridge #2 receives agent_create_failed (NOT ack!).
Create1Fail ==
  /\ c1 \in {"creating", "configuring"}
  /\ c1' = "failed"
  /\ c2' = IF c2 = "awaiting" THEN "failed" ELSE c2
  /\ liveAgents' = IF c1 = "configuring" THEN liveAgents \ {"s1"} ELSE liveAgents
  /\ IF tableKey = "s1" THEN
       IF priorRecord THEN
         /\ tableKey' = "s0"
         /\ indexSet' = (indexSet \ {"s1"}) \cup {"s0"}
       ELSE
         /\ indexSet' = indexSet \ {"s1"}
         /\ tableKey' = "none"
     ELSE
       /\ UNCHANGED <<tableKey, indexSet>>
  /\ UNCHANGED <<relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch, disconnectPc, reconnected, priorRecord, acked>>

-----------------------------------------------------------------------------
(* HubBridge #2 retry create_agent_request(K) with shared Connector.pendingCreates *)

\* Bridge #2 checks shared Connector.pendingCreates.get(K):
\*   - If c1 \in {"creating", "configuring"}, pendingCreates[K] is in flight -> await it (c2' = "awaiting")!
\*   - Else if tableKey # "none" /\ tableKey \in liveAgents (c1 = "done"), dedup ack immediately.
\*   - Else (c1 = "failed", rolled back to "none" or dead "s0"), cleanly create fresh s2.
Create2Receive ==
  /\ bridgeEpoch = 2
  /\ c2 = "idle"
  /\ c1 # "idle"
  /\ disconnectPc = "idle"
  /\ IF c1 \in {"creating", "configuring"} THEN
       /\ c2' = "awaiting"
       /\ UNCHANGED <<tableKey, indexSet, acked>>
     ELSE IF tableKey # "none" /\ tableKey \in liveAgents THEN
       /\ c2' = "done"
       /\ acked' = acked \cup {tableKey}
       /\ UNCHANGED <<tableKey, indexSet>>
     ELSE
       /\ c2' = "creating"
       /\ indexSet' = (indexSet \ (IF tableKey # "none" /\ tableKey # "s2" THEN {tableKey} ELSE {})) \cup {"s2"}
       /\ tableKey' = "s2"
       /\ UNCHANGED acked
  /\ UNCHANGED <<relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch, disconnectPc, reconnected, c1, priorRecord, liveAgents>>

Create2Finish ==
  /\ c2 = "creating"
  /\ liveAgents' = liveAgents \cup {"s2"}
  /\ acked' = IF bridgeEpoch = 2 THEN acked \cup {"s2"} ELSE acked
  /\ c2' = "done"
  /\ UNCHANGED <<relPresent, disconnecting, connState, gen, sockGen, sockState, bridgeEpoch, disconnectPc, reconnected, c1, priorRecord, tableKey, indexSet>>

-----------------------------------------------------------------------------
Terminal ==
  /\ disconnectPc \in {"idle", "done"}
  /\ sockState # "opening"
  /\ c1 \in {"idle", "done", "failed"}
  /\ c2 \in {"idle", "done", "failed"}
  /\ UNCHANGED vars

Next ==
  \/ DisconnectStart
  \/ ReconnectNowBlocked
  \/ DisconnectFinish
  \/ WsDropAndRetry
  \/ Socket2Open
  \/ ConnectTryCatchFail
  \/ Create1Put
  \/ Create1SessionLive
  \/ Create1Finish
  \/ Create1Fail
  \/ Create2Receive
  \/ Create2Finish
  \/ Terminal

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Safety Invariants — ALL must hold with 0 violations! *)

TypeOK ==
  /\ relPresent \in BOOLEAN
  /\ disconnecting \in BOOLEAN
  /\ connState \in {"connected", "reconnecting", "not_connected"}
  /\ gen \in 1..5
  /\ sockGen \in 0..5
  /\ sockState \in {"none", "opening", "open"}
  /\ bridgeEpoch \in 0..2
  /\ disconnectPc \in {"idle", "revoking", "done"}
  /\ reconnected \in BOOLEAN
  /\ c1 \in {"idle", "creating", "configuring", "done", "failed"}
  /\ c2 \in {"idle", "awaiting", "creating", "done", "failed"}
  /\ priorRecord \in BOOLEAN
  /\ tableKey \in {"none", "s0", "s1", "s2"}
  /\ indexSet \subseteq Sessions
  /\ liveAgents \subseteq Sessions
  /\ acked \subseteq Sessions

OpenSocketMatchesGen ==
  sockState = "open" => sockGen = gen

BridgeRequiresOpenSocket ==
  bridgeEpoch > 0 => sockState = "open"

SingleConnIdempotencyAndStoreSafe ==
  (~reconnected) =>
    /\ Cardinality(liveAgents) <= 1
    /\ (tableKey = "none" => indexSet = {})
    /\ (tableKey # "none" => indexSet = {tableKey})
    /\ (\A s \in acked : s \in indexSet /\ tableKey = s /\ s \in liveAgents)
    /\ (\A s \in liveAgents : s \in indexSet)

NoLiveBridgeWhenDisconnected ==
  connState = "not_connected" => (bridgeEpoch = 0 /\ sockState = "none")

ConnectedRequiresRelationship ==
  connState = "connected" => relPresent

UniqueSessionPerIdempotencyKey ==
  Cardinality(liveAgents) <= 1

StoreIndexMatchesTable ==
  /\ (tableKey = "none" => indexSet = {})
  /\ (tableKey # "none" => indexSet = {tableKey})

AcknowledgedRunTrackedInStore ==
  \A s \in acked : s \in indexSet /\ tableKey = s /\ s \in liveAgents

=============================================================================
