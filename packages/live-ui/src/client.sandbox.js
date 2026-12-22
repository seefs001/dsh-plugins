window.__ModuleLoader__.load({
  id: 'dsh-live-ui',
  chunk: 'client.sandbox.js',
  factory() {
    const OP_URL = 'live-ui/op'

    function createSandboxPool() {
      const records = new Map()
      let destroyed = false

      function getRecord(instanceId) {
        let rec = records.get(instanceId)
        if (!rec) {
          rec = {
            listener: null,
            inFlight: false,
            controller: null,
            pending: null,
            disposed: false,
          }
          records.set(instanceId, rec)
        }
        return rec
      }

      function notify(rec, payload) {
        if (destroyed || rec.disposed) return
        if (typeof rec.listener === 'function') {
          try {
            rec.listener(payload)
          } catch {}
        }
      }

      function buildBody(instanceId, req) {
        const body = { op: req.op, instanceId, seq: req.seq }
        if (req.op === 'update') {
          body.code = req.code
        } else if (req.op === 'event') {
          body.handlerId = req.handlerId
          if (req.value !== undefined) body.value = req.value
        }
        return body
      }

      async function pump(instanceId, rec, req) {
        if (destroyed || rec.disposed || typeof fetch !== 'function') return
        rec.inFlight = true
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        rec.controller = controller
        try {
          const res = await fetch(OP_URL, {
            method: 'POST',
            headers: {
              accept: 'application/json',
              'content-type': 'application/json',
            },
            body: JSON.stringify(buildBody(instanceId, req)),
            signal: controller ? controller.signal : undefined,
          })
          if (destroyed || rec.disposed) return
          let data = null
          try {
            data = await res.json()
          } catch {}
          if (destroyed || rec.disposed) return
          if (res.ok && data && data.ok === true) {
            const result = data.result && typeof data.result === 'object' ? data.result : {}
            notify(rec, {
              type: 'render',
              instanceId,
              seq: req.seq,
              tree: Object.hasOwn(result, 'tree') ? result.tree : null,
              stateCount: typeof result.stateCount === 'number' ? result.stateCount : 0,
              dirty: Boolean(result.dirty),
              warnings: Array.isArray(result.warnings) ? result.warnings : [],
              intents: Array.isArray(result.intents) ? result.intents : [],
            })
          } else {
            const errMsg = typeof data?.error === 'string' && data.error
              ? data.error
              : (res.ok ? 'Sandbox execution failed' : `Sandbox request failed (${res.status})`)
            notify(rec, {
              type: 'error',
              instanceId,
              seq: req.seq,
              error: errMsg,
            })
          }
        } catch (err) {
          if (destroyed || rec.disposed || controller?.signal?.aborted) return
          notify(rec, {
            type: 'error',
            instanceId,
            seq: req.seq,
            error: err instanceof Error && err.message ? err.message : 'Sandbox request failed',
          })
        } finally {
          if (rec.controller === controller) rec.controller = null
          rec.inFlight = false
          if (!destroyed && !rec.disposed && rec.pending) {
            const next = rec.pending
            rec.pending = null
            void pump(instanceId, rec, next)
          }
        }
      }

      function enqueue(instanceId, req) {
        if (destroyed || typeof fetch !== 'function') return
        const rec = getRecord(instanceId)
        if (rec.disposed) return
        if (!rec.inFlight) {
          void pump(instanceId, rec, req)
          return
        }
        if (req.op === 'reset' || rec.pending?.op !== 'reset') {
          rec.pending = req
        }
      }

      return {
        mount(instanceId, listener) {
          if (destroyed) return () => {}
          const rec = getRecord(instanceId)
          rec.disposed = false
          rec.listener = typeof listener === 'function' ? listener : null
          return () => {
            const cur = records.get(instanceId)
            if (cur && cur.listener === listener) {
              cur.listener = null
            }
          }
        },

        update(instanceId, compiledCode, seq) {
          enqueue(instanceId, {
            op: 'update',
            code: typeof compiledCode === 'string' ? compiledCode : '',
            seq,
          })
        },

        dispatchEvent(instanceId, handlerId, value, seq) {
          enqueue(instanceId, {
            op: 'event',
            handlerId,
            value,
            seq,
          })
        },

        reset(instanceId, seq) {
          enqueue(instanceId, {
            op: 'reset',
            seq,
          })
        },

        dispose(instanceId) {
          const rec = records.get(instanceId)
          if (rec) {
            rec.disposed = true
            rec.pending = null
            if (rec.controller) {
              try { rec.controller.abort() } catch {}
              rec.controller = null
            }
            records.delete(instanceId)
          }
          if (typeof fetch === 'function') {
            try {
              const req = fetch(OP_URL, {
                method: 'POST',
                headers: {
                  accept: 'application/json',
                  'content-type': 'application/json',
                },
                body: JSON.stringify({ op: 'dispose', instanceId }),
              })
              if (req && typeof req.catch === 'function') req.catch(() => {})
            } catch {}
          }
        },

        destroy() {
          if (destroyed) return
          destroyed = true
          for (const rec of records.values()) {
            rec.disposed = true
            rec.pending = null
            if (rec.controller) {
              try { rec.controller.abort() } catch {}
              rec.controller = null
            }
          }
          records.clear()
        },
      }
    }

    return { createSandboxPool }
  },
})
