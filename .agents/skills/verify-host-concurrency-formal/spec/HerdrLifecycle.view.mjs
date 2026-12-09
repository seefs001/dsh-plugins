export const title = 'Herdr Core Client and WebSocket Stream Bridge Lifecycle (Fixed)'

export const colors = {
  idle: 'tan',
  connecting: 'blue',
  ready: 'teal',
  recovering: 'yellow',
  broken: 'orange',
  disposed: 'purple',
}

function hasStaleEventChan(v) {
  if (v.eventChanToken === 0) return false
  return v.eventChanToken !== v.connToken || !v.hasSocket || v.phase !== 'framed'
    || (v.status !== 'bootstrapping' && v.status !== 'ready')
}

export function state(v) {
  if (v.status === 'disposed') {
    if (v.startProc === 'spawning') return 'Disposed (start subprocess alive)'
    return 'Disposed'
  }
  const stale = hasStaleEventChan(v)
  if (v.status === 'ready') {
    if (!v.hasSocket) {
      return stale ? 'Zombie ready (stale event channel)' : 'Ready without socket (zombie)'
    }
    return stale ? 'Stale event channel active' : 'Ready'
  }
  if (v.status === 'bootstrapping') {
    if (!v.hasSocket) return 'Bootstrapping without socket'
    return stale ? 'Stale event channel active' : 'Bootstrapping'
  }
  if (stale) return 'Stale event channel active'
  if (v.status === 'reconnecting') return 'Reconnecting'
  if (v.status === 'handshaking') return 'Handshaking'
  if (v.status === 'connecting') return 'Connecting'
  return 'Disconnected'
}

export function group(v) {
  if (v.status === 'disposed') {
    return v.startProc === 'spawning' ? 'broken' : 'disposed'
  }
  const stale = hasStaleEventChan(v)
  if (v.status === 'ready') return (!v.hasSocket || stale) ? 'broken' : 'ready'
  if (v.status === 'bootstrapping') return (!v.hasSocket || stale) ? 'broken' : 'connecting'
  if (stale) return 'broken'
  if (v.status === 'reconnecting') return 'recovering'
  if (v.status === 'connecting' || v.status === 'handshaking') return 'connecting'
  return 'idle'
}

const KEPT_EDGES = new Set([
  'Disconnected -> Connecting',
  'Disconnected -> Disposed',
  'Connecting -> Handshaking',
  'Connecting -> Reconnecting',
  'Handshaking -> Bootstrapping',
  'Handshaking -> Reconnecting',
  'Bootstrapping -> Ready',
  'Bootstrapping -> Reconnecting',
  'Ready -> Reconnecting',
  'Ready -> Disposed',
  'Reconnecting -> Connecting',
  'Reconnecting -> Disposed',
])

export function step(action, from, to) {
  const fromS = state(from)
  const toS = state(to)
  if (fromS !== toS && !KEPT_EDGES.has(`${fromS} -> ${toS}`)) {
    return null
  }
  switch (action) {
    case 'Start':
      return 'client starts connecting'
    case 'ReconnectTimerFire':
      return 'reconnect timer fires'
    case 'ReconnectNow':
      return 'caller triggers reconnect'
    case 'SocketConnect':
      return 'socket connects'
    case 'HelloOk':
      return 'hello succeeds'
    case 'HelloBadRemainder':
      return 'hello bad frame tears down socket'
    case 'SocketDrop':
      return 'socket drops'
    case 'TermSubRpcResolves':
      return 'event subscribe reply arrives'
    case 'TermSubResume':
      return 'event subscribe completes'
    case 'TermSubCatch':
      return 'bootstrap catches failed subscribe'
    case 'DocsSubOk':
      return 'doc subscribe succeeds'
    case 'DocsSubSwallowed':
      return 'doc subscribe failure swallowed'
    case 'SecondaryFetchDone':
      return 'bootstrap finishes'
    case 'StartServerBegin':
      return 'start server spawns subprocess'
    case 'StartServerExitOk':
      return 'start server exits and reconnects'
    case 'StartServerExitFail':
      return 'start server fails'
    case 'StartServerWaitDone':
      return 'start server finishes waiting'
    case 'BridgeAttachBegin':
      return 'browser requests terminal attach'
    case 'BridgeAttachResolves':
      return to.bridgeStream === 'open'
        ? 'terminal attach succeeds'
        : 'cancelled attach resolves'
    case 'BridgeFinishCancelledAttach':
      return 'cancelled attach detaches'
    case 'BridgeDetachOrClose':
      return from.bridgeStream === 'pending'
        ? 'browser cancels pending attach'
        : 'browser detaches terminal'
    case 'CoreStreamClose':
      return 'core closes terminal stream'
    case 'Dispose':
      return 'plugin disposes cleanly'
    case 'Done':
      return 'stays disposed'
    default:
      return action
  }
}
