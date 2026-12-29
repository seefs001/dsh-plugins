------------------------ MODULE HerdrLifecycle ------------------------
EXTENDS Naturals

\* Sync commit: eb046fa
\* Bounded formal model of HerdrCoreClient + HerdrWsBridge concurrent lifecycle
\* with faithful Node.js macrotask vs microtask scheduling semantics.
\* Source files modeled:
\*   - packages/herdr/lib/core-client.js (including #bootstrapRefreshes flush/clear)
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
  startProc,           \* #spawnStartServer subprocess / #waitForReady state
  coreAttach,          \* this.#attachChannels.size > 0
  bridgeStream,        \* ws-bridge.js client.pendingAttaches / client.streams for localId=1
  bootRefreshBuffered, \* this.#bootstrapRefreshes.size > 0 (queued during bootstrapping)
  refreshScheduled     \* this.#refreshTimers.size > 0 (active refresh timer while ready)

vars == <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken,
          bootPc, bootToken, startProc, coreAttach, bridgeStream,
          bootRefreshBuffered, refreshScheduled>>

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
  /\ bootRefreshBuffered \in BOOLEAN
  /\ refreshScheduled \in BOOLEAN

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
  /\ bootRefreshBuffered = FALSE
  /\ refreshScheduled = FALSE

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
  /\ UNCHANGED <<bootPc, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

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
  /\ UNCHANGED <<bootPc, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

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
  /\ bootRefreshBuffered' = FALSE
  /\ refreshScheduled' = FALSE
  /\ UNCHANGED <<bootToken, startProc>>

\* socket.on('connect')
SocketConnect ==
  /\ NoPendingMicrotask
  /\ hasSocket
  /\ phase = "connecting"
  /\ status # "disposed"
  /\ phase' = "handshaking"
  /\ status' = "handshaking"
  /\ UNCHANGED <<hasSocket, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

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
  /\ UNCHANGED <<hasSocket, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

\* #onHandshakeData: hello reply + oversized/malformed frame in remainder -> #teardownSocket(true).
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
  /\ bootRefreshBuffered' = FALSE
  /\ refreshScheduled' = FALSE
  /\ status' = "reconnecting"
  /\ bootPc' = BootPcOnTeardown
  /\ UNCHANGED <<bootToken, startProc>>

\* socket error/close/handshake timeout -> #teardownSocket(true) (bumps connToken, clears refresh buffers/timers).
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
  /\ bootRefreshBuffered' = FALSE
  /\ refreshScheduled' = FALSE
  /\ bootPc' = BootPcOnTeardown
  /\ status' = "reconnecting"
  /\ reconnectTimer' = TRUE
  /\ UNCHANGED <<bootToken, startProc>>

\* #scheduleRefresh(key, fn): buffers during bootstrapping, schedules timer when ready (core-client.js:1102).
ScheduleRefresh ==
  /\ NoPendingMicrotask
  /\ IF status = "bootstrapping" /\ ~bootRefreshBuffered THEN
       /\ bootRefreshBuffered' = TRUE
       /\ UNCHANGED refreshScheduled
     ELSE IF status = "ready" /\ ~refreshScheduled THEN
       /\ refreshScheduled' = TRUE
       /\ UNCHANGED bootRefreshBuffered
     ELSE FALSE
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, coreAttach, bridgeStream>>

\* Scheduled refresh timer fires cleanly while ready.
RefreshTimerFire ==
  /\ NoPendingMicrotask
  /\ status = "ready"
  /\ refreshScheduled
  /\ refreshScheduled' = FALSE
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered>>

\* ---------------------------------------------------------------------------
\* #bootstrapAfterHello(token) continuations
\* ---------------------------------------------------------------------------

TermSubRpcResolves ==
  /\ NoPendingMicrotask
  /\ bootPc = "await_term"
  /\ IsLiveFramed(bootToken)
  /\ bootPc' = "term_resolved"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

TermSubResume ==
  /\ bootPc = "term_resolved"
  /\ IF ~IsLiveFramed(bootToken) THEN
       /\ bootPc' = "idle"
       /\ bootToken' = 0
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>
     ELSE
       /\ eventChanToken' = IF eventChanToken = 0 THEN bootToken ELSE eventChanToken
       /\ bootPc' = "await_docs"
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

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
       /\ bootRefreshBuffered' = FALSE
       /\ refreshScheduled' = FALSE
       /\ status' = "reconnecting"
       /\ reconnectTimer' = TRUE
       /\ UNCHANGED <<startProc>>
     ELSE
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

DocsSubOk ==
  /\ NoPendingMicrotask
  /\ bootPc = "await_docs"
  /\ IsLiveFramed(bootToken)
  /\ bootPc' = "await_sec"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

DocsSubSwallowed ==
  /\ bootPc = "docs_rejected"
  /\ IF ~IsLiveFramed(bootToken) THEN
       /\ bootPc' = "idle"
       /\ bootToken' = 0
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>
     ELSE
       /\ bootPc' = "await_sec"
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootToken, startProc, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

\* After #fetchAllSecondary settles, checks #isLiveFramedConnection(token) before setting ready,
\* re-checks #isLiveFramedConnection(token), flushes #bootstrapRefreshes into #scheduleRefresh, and clears it.
SecondaryFetchDone ==
  /\ ( (NoPendingMicrotask /\ bootPc = "await_sec" /\ IsLiveFramed(bootToken))
       \/ bootPc = "sec_settled" )
  /\ bootPc' = "idle"
  /\ bootToken' = 0
  /\ IF IsLiveFramed(bootToken) THEN
       /\ status' = "ready"
       /\ refreshScheduled' = (refreshScheduled \/ bootRefreshBuffered)
       /\ bootRefreshBuffered' = FALSE
     ELSE
       /\ UNCHANGED <<status, bootRefreshBuffered, refreshScheduled>>
  /\ UNCHANGED <<hasSocket, phase, connToken, reconnectTimer, eventChanToken, startProc, coreAttach, bridgeStream>>

\* ---------------------------------------------------------------------------
\* startServer() auto-start subprocess lifecycle
\* ---------------------------------------------------------------------------

StartServerBegin ==
  /\ NoPendingMicrotask
  /\ status \in {"disconnected", "reconnecting"}
  /\ startProc = "idle"
  /\ connToken + 4 <= MaxConn
  /\ startProc' = "spawning"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

StartServerExitOk ==
  /\ NoPendingMicrotask
  /\ startProc = "spawning"
  /\ IF status = "disposed" THEN
       /\ startProc' = "idle"
       /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>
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
       /\ bootRefreshBuffered' = FALSE
       /\ refreshScheduled' = FALSE
       /\ startProc' = "waiting_ready"
       /\ UNCHANGED <<bootToken>>

StartServerExitFail ==
  /\ NoPendingMicrotask
  /\ startProc = "spawning"
  /\ startProc' = "idle"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

StartServerWaitDone ==
  /\ NoPendingMicrotask
  /\ startProc = "waiting_ready"
  /\ status \in {"ready", "disposed"}
  /\ startProc' = "idle"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, coreAttach, bridgeStream, bootRefreshBuffered, refreshScheduled>>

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
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, coreAttach, bootRefreshBuffered, refreshScheduled>>

BridgeAttachResolves ==
  /\ NoPendingMicrotask
  /\ bridgeStream \in {"pending", "cancelled"}
  /\ status = "ready"
  /\ hasSocket
  /\ phase = "framed"
  /\ coreAttach' = TRUE
  /\ bridgeStream' = IF bridgeStream = "pending" THEN "open" ELSE "cancelling_detach"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, bootRefreshBuffered, refreshScheduled>>

BridgeFinishCancelledAttach ==
  /\ bridgeStream = "cancelling_detach"
  /\ coreAttach' = FALSE
  /\ bridgeStream' = "none"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, bootRefreshBuffered, refreshScheduled>>

BridgeDetachOrClose ==
  /\ NoPendingMicrotask
  /\ bridgeStream \in {"pending", "open"}
  /\ IF bridgeStream = "pending" THEN
       /\ bridgeStream' = "cancelled"
       /\ UNCHANGED <<coreAttach>>
     ELSE
       /\ bridgeStream' = "none"
       /\ coreAttach' = FALSE
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, bootRefreshBuffered, refreshScheduled>>

CoreStreamClose ==
  /\ NoPendingMicrotask
  /\ coreAttach
  /\ bridgeStream = "open"
  /\ coreAttach' = FALSE
  /\ bridgeStream' = "none"
  /\ UNCHANGED <<status, hasSocket, phase, connToken, reconnectTimer, eventChanToken, bootPc, bootToken, startProc, bootRefreshBuffered, refreshScheduled>>

\* ---------------------------------------------------------------------------
\* Shutdown: dispose() stops #startChild/#startTimer/#startAbort
\* and calls #teardownSocket('disposed', false) which bumps connToken and clears refresh buffers/timers.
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
  /\ bootRefreshBuffered' = FALSE
  /\ refreshScheduled' = FALSE
  /\ bootPc' = BootPcOnTeardown
  /\ startProc' = IF startProc = "spawning" THEN "idle" ELSE startProc
  /\ UNCHANGED <<bootToken>>

Done ==
  /\ status = "disposed"
  /\ bootPc = "idle"
  /\ startProc = "idle"
  /\ UNCHANGED vars

Next ==
  \/ Start
  \/ ReconnectTimerFire
  \/ ReconnectNow
  \/ SocketConnect
  \/ HelloOk
  \/ HelloBadRemainder
  \/ SocketDrop
  \/ ScheduleRefresh
  \/ RefreshTimerFire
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
\* Invariants (never weakened; strengthened for #bootstrapRefreshes)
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
    (~hasSocket /\ ~reconnectTimer /\ eventChanToken = 0 /\ ~coreAttach /\ startProc # "spawning" /\ bridgeStream = "none" /\ ~bootRefreshBuffered /\ ~refreshScheduled)

BridgeStreamConsistent ==
  /\ (bridgeStream = "open" => (coreAttach /\ hasSocket /\ phase = "framed" /\ status = "ready"))
  /\ (coreAttach => (hasSocket /\ phase = "framed" /\ bridgeStream \in {"open", "cancelling_detach"}))

ReadyNoStrandedBootstrapRefresh ==
  status = "ready" => ~bootRefreshBuffered

RefreshTimerRequiresReady ==
  refreshScheduled => (status = "ready" /\ hasSocket /\ phase = "framed")

=============================================================================
