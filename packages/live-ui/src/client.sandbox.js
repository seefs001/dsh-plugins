window.__ModuleLoader__.load({
  id: 'dsh-live-ui',
  chunk: 'client.sandbox.js',
  factory() {
    const OP_URL = 'live-ui/op'
    const CLIENT_ID_HEADER = 'x-live-ui-client-id'
    const NOT_INITIALIZED_ERROR = 'Sandbox instance not initialized'
    const MAX_QUEUE_SIZE = 64

    function createClientScopeId() {
      if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function') {
        return globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 24)
      }
      if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.getRandomValues === 'function') {
        const bytes = new Uint8Array(12)
        globalThis.crypto.getRandomValues(bytes)
        return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
      }
      return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
    }

    function createSandboxPool(options = {}) {
      const clientId = typeof options?.clientId === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(options.clientId)
        ? options.clientId
        : createClientScopeId()
      const records = new Map()
      let destroyed = false

      function getRecord(instanceId) {
        let rec = records.get(instanceId)
        if (!rec) {
          rec = {
            listener: null,
            inFlight: false,
            controller: null,
            queue: [],
            lastGoodCode: null,
            lastHadTree: false,
            disposed: false,
          }
          records.set(instanceId, rec)
        }
        return rec
      }

      function isAlive(instanceId, rec) {
        return !destroyed && !rec.disposed && records.get(instanceId) === rec
      }

      function notify(instanceId, rec, payload) {
        if (!isAlive(instanceId, rec)) return
        if (typeof rec.listener === 'function') {
          try {
            rec.listener(payload)
          } catch {}
        }
      }

      function buildHeaders() {
        return {
          accept: 'application/json',
          'content-type': 'application/json',
          [CLIENT_ID_HEADER]: clientId,
        }
      }

      function buildBody(instanceId, req) {
        const body = { op: req.op, instanceId, clientId, seq: req.seq }
        if (req.op === 'update') {
          body.code = req.code
          if (req.repaired) body.repaired = true
        } else if (req.op === 'event') {
          body.handlerId = req.handlerId
          if (req.value !== undefined) body.value = req.value
        }
        return body
      }

      function sendDispose(instanceId) {
        if (typeof fetch !== 'function') return
        try {
          const req = fetch(OP_URL, {
            method: 'POST',
            keepalive: true,
            headers: buildHeaders(),
            body: JSON.stringify({ op: 'dispose', instanceId, clientId }),
          })
          if (req && typeof req.catch === 'function') req.catch(() => {})
        } catch {}
      }

      function sendBatchDispose(instanceIds) {
        if (typeof fetch !== 'function' || !Array.isArray(instanceIds) || instanceIds.length === 0) return
        if (instanceIds.length === 1) {
          sendDispose(instanceIds[0])
          return
        }
        try {
          const req = fetch(OP_URL, {
            method: 'POST',
            keepalive: true,
            headers: buildHeaders(),
            body: JSON.stringify({ op: 'batchDispose', instanceIds, clientId }),
          })
          if (req && typeof req.catch === 'function') req.catch(() => {})
        } catch {}
      }

      async function postOp(body, signal) {
        const res = await fetch(OP_URL, {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify(body),
          signal,
        })
        let data = null
        try {
          data = await res.json()
        } catch {}
        return { res, data }
      }

      function emitRender(instanceId, rec, seq, data, recovered) {
        const result = data.result && typeof data.result === 'object' ? data.result : {}
        const tree = Object.hasOwn(result, 'tree') ? result.tree : null
        rec.lastHadTree = tree != null
        const payload = {
          type: 'render',
          instanceId,
          seq,
          tree,
          stateCount: typeof result.stateCount === 'number' ? result.stateCount : 0,
          dirty: Boolean(result.dirty),
          warnings: Array.isArray(result.warnings) ? result.warnings : [],
          intents: Array.isArray(result.intents) ? result.intents : [],
        }
        if (recovered) payload.recovered = true
        notify(instanceId, rec, payload)
      }

      function dropStaleQueuedEvents(rec, baseSeq) {
        let maxSeq = typeof baseSeq === 'number' ? baseSeq : 0
        const kept = []
        for (const item of rec.queue) {
          if (item.op === 'event') {
            if (typeof item.seq === 'number' && item.seq > maxSeq) maxSeq = item.seq
          } else {
            kept.push(item)
          }
        }
        rec.queue = kept
        return maxSeq
      }

      async function recoverInstance(instanceId, rec, seq, controller, markRecovered) {
        if (typeof rec.lastGoodCode !== 'string' || rec.lastGoodCode.length === 0) return
        const signal = controller ? controller.signal : undefined
        const { res, data } = await postOp(
          { op: 'update', instanceId, clientId, code: rec.lastGoodCode, seq },
          signal,
        )
        if (!isAlive(instanceId, rec)) return
        if (res.ok && data && data.ok === true) {
          emitRender(instanceId, rec, seq, data, markRecovered)
          return
        }
        const errMsg = typeof data?.error === 'string' && data.error
          ? data.error
          : (res.ok ? 'Sandbox execution failed' : `Sandbox request failed (${res.status})`)
        notify(instanceId, rec, {
          type: 'error',
          instanceId,
          seq,
          error: errMsg,
        })
      }

      async function pump(instanceId, rec, req) {
        if (!isAlive(instanceId, rec) || typeof fetch !== 'function') return
        rec.inFlight = true
        const controller = typeof AbortController === 'function' ? new AbortController() : null
        rec.controller = controller
        try {
          const { res, data } = await postOp(buildBody(instanceId, req), controller ? controller.signal : undefined)
          if (!isAlive(instanceId, rec)) return
          if (res.ok && data && data.ok === true) {
            const result = data.result && typeof data.result === 'object' ? data.result : {}
            if (req.op === 'update' && Object.hasOwn(result, 'tree') && result.tree != null) {
              rec.lastGoodCode = req.code
            }
            const isBlankReset = req.op === 'reset'
              && result.tree === null
              && !result.dirty
              && (typeof result.stateCount !== 'number' || result.stateCount === 0)
              && rec.lastHadTree
              && typeof rec.lastGoodCode === 'string'
              && rec.lastGoodCode.length > 0
            if (isBlankReset) {
              await recoverInstance(instanceId, rec, req.seq, controller, false)
              return
            }
            emitRender(instanceId, rec, req.seq, data, false)
          } else {
            const errMsg = typeof data?.error === 'string' && data.error
              ? data.error
              : (res.ok ? 'Sandbox execution failed' : `Sandbox request failed (${res.status})`)
            if (
              req.op === 'event'
              && errMsg === NOT_INITIALIZED_ERROR
              && typeof rec.lastGoodCode === 'string'
              && rec.lastGoodCode.length > 0
            ) {
              const recoverySeq = dropStaleQueuedEvents(rec, req.seq)
              await recoverInstance(instanceId, rec, recoverySeq, controller, true)
              return
            }
            notify(instanceId, rec, {
              type: 'error',
              instanceId,
              seq: req.seq,
              error: errMsg,
            })
          }
        } catch (err) {
          if (!isAlive(instanceId, rec) || controller?.signal?.aborted) return
          notify(instanceId, rec, {
            type: 'error',
            instanceId,
            seq: req.seq,
            error: err instanceof Error && err.message ? err.message : 'Sandbox request failed',
          })
        } finally {
          if (rec.controller === controller) rec.controller = null
          rec.inFlight = false
          if (isAlive(instanceId, rec) && rec.queue.length > 0) {
            const next = rec.queue.shift()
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
        if (req.op === 'update') {
          rec.queue = rec.queue.filter(item => item.op !== 'update')
          rec.queue.push(req)
          return
        }
        if (req.op === 'reset') {
          let latestUpdate = null
          for (const item of rec.queue) {
            if (item.op === 'update') latestUpdate = item
          }
          rec.queue = latestUpdate ? [latestUpdate, req] : [req]
          return
        }
        if (req.op === 'event') {
          const tail = rec.queue[rec.queue.length - 1]
          if (
            req.coalesce
            && tail
            && tail.op === 'event'
            && tail.coalesce
            && tail.handlerId === req.handlerId
          ) {
            rec.queue[rec.queue.length - 1] = req
            return
          }
          if (rec.queue.length >= MAX_QUEUE_SIZE) {
            const dropIdx = rec.queue.findIndex(item => item.op === 'event')
            if (dropIdx >= 0) rec.queue.splice(dropIdx, 1)
          }
          rec.queue.push(req)
        }
      }

      const onPageHide = event => {
        if (destroyed || event?.persisted) return
        const ids = [...records.keys()]
        if (ids.length > 0) sendBatchDispose(ids)
      }

      const hasPageHide = typeof window !== 'undefined'
        && typeof window.addEventListener === 'function'
        && typeof window.removeEventListener === 'function'
      if (hasPageHide) {
        window.addEventListener('pagehide', onPageHide)
      }

      return {
        clientId,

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

        update(instanceId, compiledCode, seq, opts) {
          enqueue(instanceId, {
            op: 'update',
            code: typeof compiledCode === 'string' ? compiledCode : '',
            seq,
            repaired: Boolean(opts?.repaired),
          })
        },

        dispatchEvent(instanceId, handlerId, value, seq, opts) {
          const coalesce = typeof opts?.coalesce === 'boolean'
            ? opts.coalesce
            : typeof value === 'number'
          enqueue(instanceId, {
            op: 'event',
            handlerId,
            value,
            seq,
            coalesce,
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
            rec.queue.length = 0
            rec.lastGoodCode = null
            rec.lastHadTree = false
            if (rec.controller) {
              try { rec.controller.abort() } catch {}
              rec.controller = null
            }
            records.delete(instanceId)
          }
          sendDispose(instanceId)
        },

        destroy() {
          if (destroyed) return
          destroyed = true
          if (hasPageHide) {
            window.removeEventListener('pagehide', onPageHide)
          }
          const ids = [...records.keys()]
          for (const rec of records.values()) {
            rec.disposed = true
            rec.queue.length = 0
            rec.lastGoodCode = null
            rec.lastHadTree = false
            if (rec.controller) {
              try { rec.controller.abort() } catch {}
              rec.controller = null
            }
          }
          records.clear()
          if (ids.length > 0) sendBatchDispose(ids)
        },
      }
    }

    return { createSandboxPool }
  },
})
