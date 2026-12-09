export const title = 'DSH-FS Sandbox Writable-Root Grants'

export const colors = {
  startup: 'blue',
  steady: 'teal',
  syncing: 'yellow',
  ended: 'tan',
  broken: 'pink',
}

export const state = v => {
  if (v.runtime === 'pending') return 'Waiting for sandbox'
  if (v.runtime === 'disposed') {
    return v.owner === 'claimed' ? 'Disposed with leaked owner lock' : 'Closed cleanly'
  }
  if (v.session === 'none') return 'Ready, no session'
  if (v.session === 'disposed') return 'Closed cleanly'

  const settled = v.w1 === 'idle' && v.w2 === 'idle'
  if (settled) {
    if (!v.mounted && v.granted) return 'Settled: stale grant kept'
    if (v.mounted && !v.granted) return 'Settled: active mount missing grant'
    return 'Settled and in sync'
  }
  const hasYes = v.w1 === 'snap_yes' || v.w2 === 'snap_yes'
  const hasNo = v.w1 === 'snap_no' || v.w2 === 'snap_no'
  if (hasYes && hasNo) return 'Overlapping syncs with conflicting snapshots'
  return v.mounted ? 'Syncing active mount' : 'Syncing after unmount'
}

export const group = v => {
  if (v.runtime === 'pending') return 'startup'
  if (v.runtime === 'disposed') return v.owner === 'claimed' ? 'broken' : 'ended'
  if (v.session === 'disposed') return 'ended'
  if (v.session === 'live' && v.w1 === 'idle' && v.w2 === 'idle') {
    if ((!v.mounted && v.granted) || (v.mounted && !v.granted)) return 'broken'
    return 'steady'
  }
  return v.session === 'live' ? 'syncing' : 'startup'
}

export const step = (action, from, to) => {
  const fromState = state(from)
  const toState = state(to)

  switch (action) {
    case 'InjectReady':
      return 'sandbox service attaches'
    case 'DisposePending':
      return 'plugin unloads before sandbox attaches'
    case 'SessionCreated':
      return to.mounted ? 'session starts [mount active]' : 'session starts [mount absent]'
    case 'RegisterMount':
      return 'writable mount added'
    case 'UnregisterMount':
      return 'writable mount removed'
    case 'ReconcileFinish1':
    case 'ReconcileFinish2': {
      if (to.runtime !== 'active' || to.session !== 'live') return null
      if (to.w1 === 'idle' && to.w2 === 'idle') {
        if (!to.mounted && to.granted) return 'stale sync finishes and grants removed mount'
        if (to.mounted && !to.granted) return 'stale sync finishes and revokes active mount'
        return to.granted ? 'sync finishes and grants mount' : 'sync finishes with no grant'
      }
      return to.mounted ? 'newer sync finishes first [mounted]' : 'newer sync finishes first [unmounted]'
    }
    case 'SessionDisposed':
    case 'RuntimeDispose':
      if (fromState === 'Settled and in sync' && toState === 'Closed cleanly') {
        return 'session closes or plugin unloads'
      }
      return null
    case 'Done':
      return null
    default:
      return action
  }
}
