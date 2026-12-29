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
    const setEntries = update.writes.set && typeof update.writes.set === 'object' ? Object.entries(update.writes.set) : []
    const deleteKeys = Array.isArray(update.writes.delete) ? update.writes.delete : []
    if (setEntries.length === 0 && deleteKeys.every(key => !Object.hasOwn(state.store, key))) return state
    const store = { ...state.store }
    for (const [key, value] of setEntries) store[key] = value
    for (const key of deleteKeys) delete store[key]
    return { ...state, store }
  }
  if (update.kind === 'loaded' && Array.isArray(update.names)) {
    const added = update.names.filter(name => !state.loaded.includes(name))
    if (added.length === 0) return state
    return { ...state, loaded: [...state.loaded, ...new Set(added)] }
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

export const ephemeralStateDefinition = {
  key: stateDefinition.key,
  init: emptyState,
  apply: applyState,
}

export async function registerPiState(ctx) {
  const sessionData = ctx?.get?.('sessionData')
  if (typeof sessionData?.register === 'function') {
    return sessionData.register(ephemeralStateDefinition)
  }
  return ctx.sessionProjections.register(stateDefinition)
}
