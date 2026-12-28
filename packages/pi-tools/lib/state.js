import { appendPluginRecord, pluginRecordOf, z } from './harness.js'

export const STATE_META = 'dshPiTools'
const STORE_RECORD = 'plugin:dsh-pi-tools/codemode-store'
export const emptyState = () => ({ store: {}, loaded: [] })

export function codemodeSession(session, store) {
  return {
    getSessionId: () => (typeof session?.id === 'string'
      ? session.id
      : (typeof session?.sessionId === 'string' ? session.sessionId : '')),
    getSessionFile: () => undefined,
    getBranch: () => [{ type: 'custom', customType: 'codemode-store', data: { set: store, delete: [] } }],
    appendEntry(_type, writes) {
      if (session) appendPluginRecord(session, STORE_RECORD, { version: 1, kind: 'store', writes })
    },
  }
}

export function applyState(state, event) {
  const record = pluginRecordOf(event)
  const update = record?.type === STORE_RECORD
    ? record.data
    : event.type === 'tool/result' && !event.data.message.isError ? event.data.meta?.[STATE_META] : undefined
  if (update?.version !== 1) return state
  if (update.kind === 'store' && update.writes) {
    const store = { ...state.store, ...update.writes.set }
    for (const key of update.writes.delete) delete store[key]
    return { ...state, store }
  }
  if (update.kind === 'loaded' && Array.isArray(update.names)) {
    return { ...state, loaded: [...new Set([...state.loaded, ...update.names])] }
  }
  return state
}

export const stateDefinition = {
  key: 'dsh-pi-tools:state',
  stateVersion: 2,
  stateSchema: z.object({ store: z.record(z.string(), z.json()), loaded: z.array(z.string()) }),
  init: emptyState,
  apply: applyState,
}
