------------------------ MODULE HerdrLifecycle ------------------------
EXTENDS Naturals

\* Bounded formal model of FIXED HerdrCoreClient + HerdrWsBridge concurrent lifecycle
\* with faithful Node.js macrotask vs microtask scheduling semantics.
\* Source files modeled:
\*   - packages/herdr/lib/core-client.js
\*   - packages/herdr/lib/ws-bridge.js
\*   - packages/herdr/lib/index.js

CONSTANTS MaxConn

VARIABLES
  status,          \* this.#status
  hasSocket,       \* this.#socket !== null
  phase,           \* this.#phase
  connToken,       \* this.#connToken (bumped in BOTH #connect AND #teardownSocket)
  reconnectTimer,  \* this.#reconnectTimer !== null
  eventChanToken,  \* 0 if #eventChannels empty; else oldest connToken whose channel is still in Map
  bootPc,          \* #bootstrapAfterHello async continuation PC
  bootToken,       \* token captured by #bootstrapAfterHello(token)
  startProc,       \* #spawnStartServer subprocess / #waitForReady state
  coreAttach,      \* this.#attachChannels.size > 0
  bridgeStream     \* ws-bridge.js client.pendingAttaches / client.streams for localId=1

vars == <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken,
          bootPc, bootToken, startProc, coreAttach, bridgeStream>>

Statuses == {"disconnected", "connecting", "handshaking", "bootstrapping", "ready", "reconnecting", "disposed"}
Phases == {"idle", "connecting", "handshaking", "framed"}
BootPcs == {"idle", "await_term", "term_resolved", "term_rejected",
            "await_docs", "docs_rejected", "await_sec", "sec_settled"}
StartProcs == {"idle", "spawning", "waiting_ready"}
BridgeStreams == {"none", "pending", "cancelled", "cancelling_detach", "open"}

TypeOK ==
  /\ status \in Statuses
  /\ hasSocket \in BOOLEAN
  /\ phase \in Phases
  /\ connToken \in 0..MaxConn
  /\ reconnectTimer \in BOOLEAN
  /\ eventChanToken \in 0..MaxConn
  /\ bootPc \in BootPcs
  /\ bootToken \in 0..MaxConn
  /\ startProc \in StartProcs
  /\ coreAttach \in BOOLEAN
  /\ bridgeStream \in BridgeStreams

Init ==
  /\ status = "disconnected"
  /\ hasSocket = FALSE
  /\ phase = "idle"
  /\ connToken = 0
  /\ reconnectTimer = FALSE
  /\ eventChanToken = 0
  /\ bootPc = "idle"
  /\ bootToken = 0
  /\ startProc = "idle"
  /\ coreAttach = FALSE
  /\ bridgeStream = "none"

\* Matches #isLiveFramedConnection(token)
IsLiveFramed(t) ==
  /\ t = connToken
  /\ hasSocket
  /\ phase = "framed"
  /\ status # "disposed"

\* Pending bootstrap RPCs rejected by #teardownSocket.
\* term_resolved already resolved its RPC in the same socket chunk before teardown.
BootPcOnTeardown ==
  CASE bootPc = "await_term" -> "term_rejected"
    [] bootPc = "await_docs" -> "docs_rejected"
    [] bootPc = "await_sec"  -> "sec_settled"
    [] OTHER                 -> bootPc

\* Pending attachStream RPC rejected or active stream closed by #teardownSocket.
BridgeOnTeardown ==
  IF bridgeStream \in {"pending", "cancelled", "open"} THEN "none" ELSE bridgeStream

\* Faithful V8/Node.js microtask draining: external macrotasks only run when no
\* Promise continuation microtask is queued.
\* Exception: same-chunk frame decoder error (SocketDrop during term_resolved) runs
\* synchronously inside createFrameDecoder.push(chunk) before microtasks drain.
NoPendingMicrotask ==
  /\ bootPc \notin {"term_resolved", "term_rejected", "docs_rejected", "sec_settled"}
  /\ bridgeStream # "cancelling_detach"

\* ---------------------------------------------------------------------------
\* HerdrCoreClient connection lifecycle (FIXED)
\* ---------------------------------------------------------------------------

\* start() -> #connect(). #connect() defensively clears #eventChannels.
\* Bound connToken + 3 <= MaxConn leaves room for teardown (+1) + final dispose (+1).
Start ==
  /\ NoPendingMicrotask
  /\ status \in {"disconnected", "reconnecting"}
  /\ ~hasSocket
  /\ connToken + 3 <= MaxConn
  /\ connToken' = connToken + 1
  /\ hasSocket' = TRUE
  /\ phase' = "connecting"
  /\ status' = "connecting"
  /\ reconnectTimer' = FALSE
  /\ eventChanToken' = 0
  /\ UNCHANGED <<bootPc, bootToken, startProc, coreAttach, bridgeStream>>

\* #scheduleReconnect timer callback -> guards status # disposed /\ ~hasSocket -> #connect().
ReconnectTimerFire ==
  /\ NoPendingMicrotask
  /\ reconnectTimer
  /\ status # "disposed"
  /\ ~hasSocket
  /\ connToken + 3 <= MaxConn
  /\ connToken' = connToken + 1
  /\ hasSocket' = TRUE
  /\ phase' = "connecting"
  /\ status' = "connecting"
  /\ reconnectTimer' = FALSE
  /\ eventChanToken' = 0
  /\ UNCHANGED <<bootPc, bootToken, startProc, coreAttach, bridgeStream>>

\* reconnectNow(): #teardownSocket(false) (+1) + #connect() (+1).
ReconnectNow ==
  /\ NoPendingMicrotask
  /\ status \notin {"disposed", "disconnected"}
  /\ connToken + 4 <= MaxConn
  /\ connToken' = connToken + 2
  /\ hasSocket' = TRUE
  /\ phase' = "connecting"
  /\ status' = "connecting"
  /\ reconnectTimer' = FALSE
  /\ eventChanToken' = 0
  /\ bootPc' = BootPcOnTeardown
  /\ coreAttach' = FALSE
  /\ bridgeStream' = BridgeOnTeardown
  /\ UNCHANGED <<bootToken, startProc>>

\* socket.on('connect')
SocketConnect ==
  /\ NoPendingMicrotask
  /\ hasSocket
  /\ phase = "connecting"
  /\ status # "disposed"
  /\ phase' = "handshaking"
  /\ status' = "handshaking"
  /\ UNCHANGED <<hasSocket, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, coreAttach, bridgeStream>>

\* #onHandshakeData (valid hello reply, no bad remainder) -> #bootstrapAfterHello(token)
HelloOk ==
  /\ NoPendingMicrotask
  /\ hasSocket
  /\ phase = "handshaking"
  /\ status # "disposed"
  /\ phase' = "framed"
  /\ status' = "bootstrapping"
  /\ bootPc' = "await_term"
  /\ bootToken' = connToken
  /\ UNCHANGED <<hasSocket, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream>>

\* #onHandshakeData (FIXED): hello reply + oversized/malformed frame in remainder.
\* decoder.push(remainder) invokes #handleSocketFailure -> #teardownSocket(true) (bumps connToken!),
\* then #isLiveFramedConnection(token) returns FALSE so #bootstrapAfterHello(token) is NOT called!
HelloBadRemainder ==
  /\ NoPendingMicrotask
  /\ hasSocket
  /\ phase = "handshaking"
  /\ status # "disposed"
  /\ connToken' = connToken + 1
  /\ hasSocket' = FALSE
  /\ phase' = "idle"
  /\ reconnectTimer' = TRUE
  /\ eventChanToken' = 0
  /\ coreAttach' = FALSE
  /\ bridgeStream' = BridgeOnTeardown
  /\ status' = "reconnecting"
  /\ bootPc' = BootPcOnTeardown
  /\ UNCHANGED <<bootToken, startProc>>

\* socket error/close/handshake timeout -> #teardownSocket(true) (FIXED: bumps connToken!).
\* Also reachable synchronously during term_resolved when a second frame in the same chunk fails decode.
SocketDrop ==
  /\ (NoPendingMicrotask \/ bootPc = "term_resolved")
  /\ hasSocket
  /\ status # "disposed"
  /\ connToken' = connToken + 1
  /\ hasSocket' = FALSE
  /\ phase' = "idle"
  /\ eventChanToken' = 0
  /\ coreAttach' = FALSE
  /\ bridgeStream' = BridgeOnTeardown
  /\ bootPc' = BootPcOnTeardown
  /\ status' = "reconnecting"
  /\ reconnectTimer' = TRUE
  /\ UNCHANGED <<bootToken, startProc>>

\* ---------------------------------------------------------------------------
\* #bootstrapAfterHello async continuation steps (FIXED)
\* ---------------------------------------------------------------------------

\* channel-0 RPC response for events.subscribe({}) resolves promise (queues microtask)
TermSubRpcResolves ==
  /\ NoPendingMicrotask
  /\ bootPc = "await_term"
  /\ IsLiveFramed(bootToken)
  /\ bootPc' = "term_resolved"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootToken, startProc, coreAttach, bridgeStream>>

\* FIXED: #subscribeChannel checks #isLiveFramedConnection(token) before registering #eventChannels!
TermSubResume ==
  /\ bootPc = "term_resolved"
  /\ IF ~IsLiveFramed(bootToken) THEN
       /\ bootPc' = "idle"
       /\ bootToken' = 0
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream>>
     ELSE
       /\ eventChanToken' = IF eventChanToken = 0 THEN bootToken ELSE eventChanToken
       /\ bootPc' = "await_docs"
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, bootToken, startProc, coreAttach, bridgeStream>>

\* FIXED: catch (err) checks #isLiveFramedConnection(token) before calling #handleSocketFailure.
TermSubCatch ==
  /\ bootPc = "term_rejected"
  /\ bootPc' = "idle"
  /\ bootToken' = 0
  /\ IF IsLiveFramed(bootToken) THEN
       /\ connToken' = connToken + 1
       /\ hasSocket' = FALSE
       /\ phase' = "idle"
       /\ eventChanToken' = 0
       /\ coreAttach' = FALSE
       /\ bridgeStream' = BridgeOnTeardown
       /\ status' = "reconnecting"
       /\ reconnectTimer' = TRUE
       /\ UNCHANGED <<startProc>>
     ELSE
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream>>

\* events.subscribe({ docs }) succeeds -> calls #fetchAllSecondary(token)
DocsSubOk ==
  /\ NoPendingMicrotask
  /\ bootPc = "await_docs"
  /\ IsLiveFramed(bootToken)
  /\ bootPc' = "await_sec"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootToken, startProc, coreAttach, bridgeStream>>

\* FIXED: after catch {} swallows docs subscribe error, checks #isLiveFramedConnection(token)!
DocsSubSwallowed ==
  /\ bootPc = "docs_rejected"
  /\ IF ~IsLiveFramed(bootToken) THEN
       /\ bootPc' = "idle"
       /\ bootToken' = 0
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream>>
     ELSE
       /\ bootPc' = "await_sec"
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootToken, startProc, coreAttach, bridgeStream>>

\* FIXED: after #fetchAllSecondary settles, checks #isLiveFramedConnection(token) before setting ready!
SecondaryFetchDone ==
  /\ ( (NoPendingMicrotask /\ bootPc = "await_sec" /\ IsLiveFramed(bootToken))
       \/ bootPc = "sec_settled" )
  /\ bootPc' = "idle"
  /\ bootToken' = 0
  /\ IF IsLiveFramed(bootToken) THEN
       status' = "ready"
     ELSE
       status' = status
  /\ UNCHANGED <<hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream>>

\* ---------------------------------------------------------------------------
\* startServer() auto-start subprocess lifecycle (FIXED)
\* ---------------------------------------------------------------------------

StartServerBegin ==
  /\ NoPendingMicrotask
  /\ status \in {"disconnected", "reconnecting"}
  /\ startProc = "idle"
  /\ connToken + 4 <= MaxConn
  /\ startProc' = "spawning"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream>>

StartServerExitOk ==
  /\ NoPendingMicrotask
  /\ startProc = "spawning"
  /\ IF status = "disposed" THEN
       /\ startProc' = "idle"
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream>>
     ELSE
       /\ connToken + 4 <= MaxConn
       /\ connToken' = connToken + 2
       /\ hasSocket' = TRUE
       /\ phase' = "connecting"
       /\ status' = "connecting"
       /\ reconnectTimer' = FALSE
       /\ eventChanToken' = 0
       /\ bootPc' = BootPcOnTeardown
       /\ coreAttach' = FALSE
       /\ bridgeStream' = BridgeOnTeardown
       /\ startProc' = "waiting_ready"
       /\ UNCHANGED <<bootToken>>

StartServerExitFail ==
  /\ NoPendingMicrotask
  /\ startProc = "spawning"
  /\ startProc' = "idle"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream>>

StartServerWaitDone ==
  /\ NoPendingMicrotask
  /\ startProc = "waiting_ready"
  /\ status \in {"ready", "disposed"}
  /\ startProc' = "idle"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream>>

\* ---------------------------------------------------------------------------
\* HerdrWsBridge stream lifecycle
\* ---------------------------------------------------------------------------

BridgeAttachBegin ==
  /\ NoPendingMicrotask
  /\ bridgeStream = "none"
  /\ status = "ready"
  /\ hasSocket
  /\ phase = "framed"
  /\ bridgeStream' = "pending"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, coreAttach>>

BridgeAttachResolves ==
  /\ NoPendingMicrotask
  /\ bridgeStream \in {"pending", "cancelled"}
  /\ status = "ready"
  /\ hasSocket
  /\ phase = "framed"
  /\ coreAttach' = TRUE
  /\ bridgeStream' = IF bridgeStream = "pending" THEN "open" ELSE "cancelling_detach"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc>>

BridgeFinishCancelledAttach ==
  /\ bridgeStream = "cancelling_detach"
  /\ coreAttach' = FALSE
  /\ bridgeStream' = "none"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc>>

BridgeDetachOrClose ==
  /\ NoPendingMicrotask
  /\ bridgeStream \in {"pending", "open"}
  /\ IF bridgeStream = "pending" THEN
       /\ bridgeStream' = "cancelled"
       /\ UNCHANGED <<coreAttach>>
     ELSE
       /\ bridgeStream' = "none"
       /\ coreAttach' = FALSE
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc>>

CoreStreamClose ==
  /\ NoPendingMicrotask
  /\ coreAttach
  /\ bridgeStream = "open"
  /\ coreAttach' = FALSE
  /\ bridgeStream' = "none"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc>>

\* ---------------------------------------------------------------------------
\* Shutdown (FIXED): dispose() stops #startChild/#startTimer/#startAbort
\* and calls #teardownSocket('disposed', false) which bumps connToken!
\* ---------------------------------------------------------------------------
Dispose ==
  /\ NoPendingMicrotask
  /\ status # "disposed"
  /\ status' = "disposed"
  /\ connToken' = IF connToken < MaxConn THEN connToken + 1 ELSE connToken
  /\ hasSocket' = FALSE
  /\ phase' = "idle"
  /\ reconnectTimer' = FALSE
  /\ eventChanToken' = 0
  /\ coreAttach' = FALSE
  /\ bridgeStream' = "none"
  /\ bootPc' = BootPcOnTeardown
  /\ startProc' = IF startProc = "spawning" THEN "idle" ELSE startProc
  /\ UNCHANGED <<bootToken>>

Done ==
  /\ status = "disposed"
  /\ bootPc = "idle"
  /\ startProc = "idle"
  /\ bridgeStream = "none"
  /\ UNCHANGED vars

Next ==
  \/ Start
  \/ ReconnectTimerFire
  \/ ReconnectNow
  \/ SocketConnect
  \/ HelloOk
  \/ HelloBadRemainder
  \/ SocketDrop
  \/ TermSubRpcResolves
  \/ TermSubResume
  \/ TermSubCatch
  \/ DocsSubOk
  \/ DocsSubSwallowed
  \/ SecondaryFetchDone
  \/ StartServerBegin
  \/ StartServerExitOk
  \/ StartServerExitFail
  \/ StartServerWaitDone
  \/ BridgeAttachBegin
  \/ BridgeAttachResolves
  \/ BridgeFinishCancelledAttach
  \/ BridgeDetachOrClose
  \/ CoreStreamClose
  \/ Dispose
  \/ Done

Spec == Init /\ [][Next]_vars

\* ---------------------------------------------------------------------------
\* Invariants (IDENTICAL to audit model; never weakened)
\* ---------------------------------------------------------------------------

ReadyImpliesLiveSocket ==
  status = "ready" => (hasSocket /\ phase = "framed" /\ ~reconnectTimer)

BootstrappingImpliesFramedSocket ==
  status = "bootstrapping" => (hasSocket /\ phase = "framed" /\ ~reconnectTimer)

EventChannelMatchesConnection ==
  eventChanToken # 0 =>
    (eventChanToken = connToken /\ hasSocket /\ phase = "framed" /\ status \in {"bootstrapping", "ready"})

DisposedNoLeakedResources ==
  status = "disposed" =>
    (~hasSocket /\ ~reconnectTimer /\ eventChanToken = 0 /\ ~coreAttach /\ startProc # "spawning" /\ bridgeStream = "none")

BridgeStreamConsistent ==
  /\ (bridgeStream = "open" => (coreAttach /\ hasSocket /\ phase = "framed" /\ status = "ready"))
  /\ (coreAttach => (hasSocket /\ phase = "framed" /\ bridgeStream \in {"open", "cancelling_detach"}))

=============================================================================
