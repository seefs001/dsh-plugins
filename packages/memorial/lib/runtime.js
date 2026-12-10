import { attachSessionLifecycleBus } from './session-lifecycle.js'

export function createRuntimeTracker(ctx) {
  const lifecycle = attachSessionLifecycleBus(ctx)

  return {
    snapshotFor(sessionIds) {
      return lifecycle.bus.snapshotFor(sessionIds, ctx)
    },
    dispose() {
      lifecycle.dispose()
    },
  }
}
