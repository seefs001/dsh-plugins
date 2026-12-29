export const title = 'ACP Workbench Session Runtime Lifecycle'

export const colors = {
  Offline: 'tan',
  Startup: 'blue',
  Ready: 'teal',
  ActiveTurn: 'purple',
  ShuttingDown: 'orange',
  Broken: 'pink',
}

export const state = v => {
  if (!v.hasRuntime && v.shutdownPc === 'none') {
    if (v.state === 'disconnected' || v.state === 'error') {
      return v.state === 'error' ? 'Error (no runtime)' : 'Disconnected'
    }
    return `Ghost ${v.state} (no runtime)`
  }
  if (v.shutdownPc === 'disconnecting') return 'Disconnecting'
  if (v.shutdownPc === 'failing') return 'Failing shutdown'
  if (v.connectPc === 'spawning') return 'Starting (spawning)'
  if (v.connectPc === 'note_advertised') return 'Starting (saving catalog)'
  if (v.state === 'idle') return 'Idle'
  if (v.state === 'waiting') return 'Waiting on user'
  if (v.state === 'canceling') {
    return v.rpcInFlight || v.promptPc === 'flushing_running'
      ? 'Canceling turn'
      : 'Wedged canceling (no RPC)'
  }
  if (v.state === 'running') {
    return v.promptPc === 'flushing_running' ? 'Prompt flushing' : 'Running turn'
  }
  return v.state
}

export const group = v => {
  if (!v.hasRuntime && v.shutdownPc === 'none') {
    return v.state === 'disconnected' || v.state === 'error' ? 'Offline' : 'Broken'
  }
  if (v.shutdownPc !== 'none') return 'ShuttingDown'
  if (v.connectPc !== 'none') return 'Startup'
  if (v.state === 'idle') return 'Ready'
  if (v.state === 'canceling' && !v.rpcInFlight && v.promptPc !== 'flushing_running') return 'Broken'
  return 'ActiveTurn'
}

export const step = action => {
  switch (action) {
    case 'ConnectStart': return 'start connect'
    case 'ConnectOpenSession': return 'open remote session'
    case 'ConnectFinish': return 'finish connect -> idle'
    case 'ConnectAbortNoteAdvertised': return 'abort connect after catalog save'
    case 'ConnectAbortSpawning': return 'abort connect during spawn'
    case 'PromptStart': return 'submit prompt'
    case 'PromptSendRpc': return 'send session/prompt RPC'
    case 'PromptAbortedDisconnected': return 'prompt aborts on closed runtime'
    case 'PromptCanceledBeforeSend': return 'cancel before send -> idle'
    case 'PromptAbortedBeforeSend': return 'prompt throws before send'
    case 'PromptRpcComplete': return 'prompt RPC completes'
    case 'AcquireIdleLease': return 'acquire startup/delegation idle lease'
    case 'ReleaseIdleLease': return 'release idle lease'
    case 'BgTaskSpawn': return 'background task spawns during turn'
    case 'PromptRpcDeferEnd': return 'prompt resolves -> defer end for background task'
    case 'DeferredFinishNatural': return 'deferred turn completes after background task settles'
    case 'DetachDeferred': return 'detach deferred turn -> idle with detached task'
    case 'BgTaskSettled': return 'background task settles naturally'
    case 'StopBgRpcStart': return 'stop background task via RPC'
    case 'StopBgRpcComplete': return 'background stop RPC succeeds'
    case 'StopBgRpcFailOrDecline': return 'background stop RPC fails/declines'
    case 'StopBgAgent': return 'stop background task via agent turn'
    case 'StopBgReconnect': return 'stop background task via reconnect'
    case 'UserCancelDuringDeferred': return 'cancel deferred turn -> idle'
    case 'InteractionOpen': return 'CLI requests approval'
    case 'InteractionRespond': return 'user responds'
    case 'UserCancelDuringStarting': return 'cancel during startup'
    case 'UserCancelDuringTurn': return 'cancel active turn'
    case 'CancelTimeout': return '5s cancel timeout'
    case 'AutoReapIdle': return 'idle auto-reap'
    case 'UserDisconnect': return 'disconnect'
    case 'ProcessCrash': return 'CLI process crashes'
    case 'FinishDisconnect': return 'shutdown completes (disconnected)'
    case 'FinishFailed': return 'shutdown completes (error)'
    default: return action
  }
}
