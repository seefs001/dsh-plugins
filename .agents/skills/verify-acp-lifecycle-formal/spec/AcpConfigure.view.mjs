export const title = 'ACP Workbench configure() vs Shutdown'

export const colors = {
  Ready: 'teal',
  Configuring: 'blue',
  ShuttingDown: 'orange',
  Offline: 'tan',
  Broken: 'pink',
}

export const state = v => {
  if (!v.hasRuntime && v.shutdownPc === 'none') {
    if (v.state === 'disconnected') return 'Disconnected'
    if (v.state === 'error') return 'Error (no runtime)'
    return `Ghost ${v.state} (no runtime)`
  }
  if (v.shutdownPc === 'disconnecting') return 'Disconnecting'
  if (v.shutdownPc === 'failing') return 'Failing shutdown'
  if (v.configPc === 'rpc') return 'Configuring (RPC in flight)'
  if (v.configPc === 'note_advertised') return 'Configuring (saving catalog)'
  return 'Idle'
}

export const group = v => {
  if (!v.hasRuntime && v.shutdownPc === 'none') {
    return v.state === 'disconnected' || v.state === 'error' ? 'Offline' : 'Broken'
  }
  if (v.shutdownPc !== 'none') return 'ShuttingDown'
  if (v.configPc !== 'none') return 'Configuring'
  return 'Ready'
}

export const step = action => {
  switch (action) {
    case 'ConfigureStart': return 'switch mode or model'
    case 'ConfigureRpcDone': return 'RPC succeeds, save catalog'
    case 'ConfigureRpcAborted': return 'RPC aborts on stale runtime'
    case 'ConfigureFinish': return 'finish configure -> idle'
    case 'ConfigureNoteAdvertisedAborted': return 'abort configure after catalog save'
    case 'CancelOrDisconnect': return 'cancel or disconnect'
    case 'ProcessCrash': return 'CLI crashes'
    case 'FinishDisconnect': return 'shutdown completes (disconnected)'
    case 'FinishFailed': return 'shutdown completes (error)'
    case 'Done': return 'stay offline'
    default: return action
  }
}
