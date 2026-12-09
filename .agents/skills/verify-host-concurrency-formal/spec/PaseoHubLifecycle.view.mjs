export const title = 'Paseo Hub Daemon and Idempotent Run Lifecycle (Fixed)'

export const colors = {
  Healthy: 'teal',
  Transient: 'blue',
  Disconnect: 'orange',
  Broken: 'pink',
}

function classify(v) {
  if (v.connState === 'not_connected') return { label: 'Disconnected', group: 'Disconnect' }
  if (v.disconnectPc === 'revoking') return { label: 'Disconnecting (revoking)', group: 'Disconnect' }

  if (v.c1 === 'idle' && v.c2 === 'idle') {
    if (v.connState === 'reconnecting') return { label: 'Reconnecting (idle)', group: 'Transient' }
    return { label: 'Connected (idle)', group: 'Healthy' }
  }
  if (v.acked.length > 0) return { label: 'Run acknowledged', group: 'Healthy' }
  if (v.c1 === 'failed' && v.c2 !== 'creating') return { label: 'Create rolled back', group: 'Healthy' }
  if (v.c2 === 'awaiting') return { label: 'Retry awaiting in-flight create', group: 'Transient' }
  if (v.c2 === 'creating') return { label: 'Retry creating run', group: 'Transient' }
  if (v.connState === 'reconnecting') return { label: 'Reconnecting (create in flight)', group: 'Transient' }
  if (v.bridgeEpoch === 2 && v.c2 === 'idle') return { label: 'Reconnected (create in flight)', group: 'Transient' }
  return { label: 'Creating run', group: 'Transient' }
}

export const state = v => classify(v).label
export const group = v => classify(v).group

export function step(action, from, to) {
  switch (action) {
    case 'DisconnectStart': return 'operator starts disconnect'
    case 'ReconnectNowBlocked': return null
    case 'DisconnectFinish': return 'disconnect finishes'
    case 'WsDropAndRetry': return 'WS drops and retries'
    case 'Socket2Open': return to.sockState === 'open' ? 'new socket opens' : 'stale socket closed'
    case 'Create1Put': return 'Hub requests create (key K)'
    case 'Create1SessionLive': return 'DSH session configuring'
    case 'Create1Finish': return to.c2 === 'done' ? 'in-flight create resolves retry' : 'first create finishes'
    case 'Create1Fail': return to.c2 === 'failed' ? 'in-flight create fails retry' : 'create fails and rolls back'
    case 'Create2Receive':
      if (to.c2 === 'awaiting') return 'Hub retries create (awaits pending)'
      if (to.c2 === 'done') return 'Hub retries create (dedup ack)'
      return 'Hub retries create (new s2)'
    case 'Create2Finish': return 'retry create finishes'
    case 'Terminal': return null
    default: return action
  }
}
