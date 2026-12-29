export const title = 'DSH-FS Task-Board Bidirectional Sync'

export const colors = {
  steady: 'teal',
  pending: 'blue',
  inflight: 'yellow',
  broken: 'pink',
}

const isPhantom = v => v.hostRev > 1 + v.hostEdits + v.extEdits
const isDiverged = v => v.proc === 'idle' && !v.watchPending && (v.diskRev !== v.hostRev || v.diskVal !== v.hostVal)

export const state = v => {
  if (v.revRegressed) return 'Broken: host revision rolled back'
  if (v.lostHostUpdate) return 'Broken: host edit silently overwritten'
  if (isDiverged(v)) return 'Broken: settled disk stuck on older rev'
  if (isPhantom(v)) return 'Broken: phantom revision bump on unchanged file'

  if (v.proc === 'validated_ok') {
    if (v.baseRev < v.hostRev) return 'Watcher holds stale validated edit'
    return 'Watcher validated edit, awaiting commit'
  }
  if (v.proc === 'conflict_restore') {
    if (v.stagedRev < v.hostRev) return 'Conflict recovery holds stale host snapshot'
    return 'Conflict saved, restoring host file'
  }
  if (v.watchPending) {
    if (v.echoValid && v.echoRev === v.diskRev && v.echoVal === v.diskVal) {
      return 'Disk changed (echo tracked)'
    }
    return 'Disk changed (watcher will process)'
  }
  return 'Synced'
}

export const group = v => {
  if (v.revRegressed || v.lostHostUpdate || isDiverged(v) || isPhantom(v)) return 'broken'
  if (v.proc !== 'idle') return 'inflight'
  if (v.watchPending) return 'pending'
  return 'steady'
}

export const step = (action, from, to) => {
  switch (action) {
    case 'HostUpdate':
      return from.proc !== 'idle' ? 'host edits while watcher is mid-flight' : 'host edits task and writes disk'
    case 'ExternalEditCurrent':
      return 'external tool edits file at current rev'
    case 'ExternalEditStale':
      return 'external tool saves file with stale rev'
    case 'EchoExpire':
      return 'echo suppression expires or is evicted'
    case 'WatchEchoDrop':
      return 'watcher ignores own echo'
    case 'WatchValidateOk':
      return 'watcher validates edit as current'
    case 'WatchValidateConflict':
      return 'watcher detects rev conflict and saves sidecar'
    case 'WatchCommitValidated':
      if (to.revRegressed) return 'watcher commits stale edit and rolls rev back'
      if (to.lostHostUpdate) return 'watcher commits stale edit over host update'
      if (isPhantom(to)) return 'watcher commits unchanged host file as new rev'
      return 'watcher writes and commits edit'
    case 'WatchConflictRestore':
      return 'watcher restores snapshotted host file'
    case 'SidecarFsEventIgnored':
      return 'watcher ignores .error.json/.conflict.md sidecar event'
    case 'SubpathExtensionWrite':
      return 'dsh-fs.bus.v1 subpath extension write isolated from board record'
    case 'Done':
      return null
    default:
      return action
  }
}
