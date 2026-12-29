export const title = 'DSH-FS Sandbox Writable-Root Grants & Role Failover'

export const colors = {
  startup: 'blue',
  steady: 'teal',
  syncing: 'yellow',
  ended: 'tan',
  broken: 'pink',
}

function activeOwner(v) {
  if (v.p1 === 'active') return 'p1'
  if (v.p2 === 'active') return 'p2'
  return 'none'
}

export const state = v => {
  const active = activeOwner(v)
  if ((v.p1 === 'disposed' || v.p1 === 'failed') && (v.p2 === 'unregistered' || v.p2 === 'disposed' || v.p2 === 'failed')) {
    return v.owner !== 'none' ? 'Disposed with leaked owner lock' : 'Closed cleanly'
  }
  if (v.owner === 'none' && (v.p1 === 'standby' || v.p2 === 'standby')) {
    return 'Standby failed to take over'
  }
  if (active === 'none') return `Waiting for sandbox (${v.owner})`
  if (v.session === 'none') return `Ready (${active}), no session`
  if (v.session === 'disposed') return 'Session closed'
  if (!v.sessionTracked) return `Failover (${active}), awaiting pre-step`

  const settled = v.runner === 'idle' && !v.dirty
  if (settled) {
    if (!v.mounted && v.granted) return 'Settled: stale grant kept'
    if (v.mounted && !v.granted) return 'Settled: active mount missing grant'
    return `Settled and in sync (${active})`
  }
  return v.mounted ? `Syncing active mount (${active})` : `Syncing after unmount (${active})`
}

export const group = v => {
  const active = activeOwner(v)
  if (v.owner === 'none' && (v.p1 === 'standby' || v.p2 === 'standby')) return 'broken'
  if ((v.p1 === 'disposed' || v.p1 === 'failed') && (v.p2 === 'unregistered' || v.p2 === 'disposed' || v.p2 === 'failed')) {
    return v.owner !== 'none' ? 'broken' : 'ended'
  }
  if (active === 'none') return 'startup'
  if (v.session === 'disposed') return 'ended'
  if (v.session === 'live' && v.sessionTracked && v.runner === 'idle' && !v.dirty) {
    if ((!v.mounted && v.granted) || (v.mounted && !v.granted)) return 'broken'
    return 'steady'
  }
  return v.session === 'live' ? 'syncing' : 'startup'
}

export const step = (action, _from, to) => {
  switch (action) {
    case 'Plugin2Register': return 'second adapter registers on dsh-fs.bus.v1'
    case 'InjectReadyP1': return 'p1 sandboxPolicy attaches'
    case 'InjectReadyP2': return 'p2 sandboxPolicy attaches after failover'
    case 'InjectFailedP1': return 'p1 lacks sandboxPolicy -> failover'
    case 'InjectFailedP2': return 'p2 lacks sandboxPolicy -> failover'
    case 'DisposePendingP1': return 'p1 unloads pending -> failover'
    case 'DisposePendingP2': return 'p2 unloads pending -> failover'
    case 'DisposeStandbyP2': return 'standby p2 unloads'
    case 'RuntimeDisposeP1': return 'active p1 unloads -> revokes grants & fails over'
    case 'RuntimeDisposeP2': return 'active p2 unloads -> revokes grants & fails over'
    case 'StaleRunnerExit': return 'disposed owner reconcile exits cleanly'
    case 'SessionCreatedOrPreStep': return to.mounted ? 'session reconciles [mount active]' : 'session reconciles [mount absent]'
    case 'RegisterMount': return 'writable mount added'
    case 'UnregisterMount': return 'writable mount removed'
    case 'ReconcileStep': return to.granted ? 'reconcile grants mount' : 'reconcile revokes/retries'
    case 'SessionDisposed': return 'session disposes and revokes grants'
    case 'Done': return null
    default: return action
  }
}
