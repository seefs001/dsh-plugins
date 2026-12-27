(function () {
  const MAX_TICKS = 50000
  const MAX_NODES = 450
  const MAX_DEPTH = 18
  const MAX_COMPONENT_DEPTH = 24
  const MAX_STRING = 16000
  const MAX_ARRAY_LEN = 256
  const MAX_OBJECT_KEYS = 64
  const MAX_PROPS_BYTES = 256 * 1024
  const MAX_SYNC_PASSES = 8
  const MAX_INTENTS = 4
  const FRAGMENT = '__FRAGMENT__'

  function truncateString(str) {
    return str.length > MAX_STRING ? str.slice(0, MAX_STRING) : str
  }

  function isPlainObject(val) {
    if (!val || typeof val !== 'object') return false
    const proto = Object.getPrototypeOf(val)
    return proto === Object.prototype || proto === null
  }

  function flattenChildren(items, out) {
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i]
      if (Array.isArray(item)) {
        flattenChildren(item, out)
      } else {
        out.push(item)
      }
    }
    return out
  }

  return function createInstance() {
    const stateMap = new Map()
    const memoMap = new Map()
    const refMap = new Map()
    let currentFn = null
    let handlers = new Map()
    let dirty = false
    let needsRerender = false
    let ticks = 0
    let inEventHandler = false
    let pendingIntents = []
    let warnings = []
    let componentStack = []
    let handlerSeq = 0
    let nodeCount = 0
    let nodeLimitWarned = false
    let depthLimitWarned = false
    let propsBytes = 0
    let arrayLimitWarned = false
    let objectKeyLimitWarned = false
    let propsBudgetWarned = false
    let usedSlots = null
    let lastRepaired = false

    function chargePropsBytes(n) {
      propsBytes += n
      if (propsBytes > MAX_PROPS_BYTES) {
        if (!propsBudgetWarned) {
          propsBudgetWarned = true
          warnings.push('Serialized props budget exceeded')
        }
        return false
      }
      return true
    }

    function pruneMap(map, keep) {
      const stale = []
      map.forEach(function (_v, k) {
        if (!keep.has(k)) stale.push(k)
      })
      for (let i = 0; i < stale.length; i += 1) {
        map.delete(stale[i])
      }
    }

    function nextSlotKey(key) {
      if (componentStack.length === 0) {
        throw new Error('Hooks must be called during render')
      }
      const frame = componentStack[componentStack.length - 1]
      const idx = frame.hookIdx
      frame.hookIdx += 1
      const hasKey = key !== null && key !== undefined && key !== ''
      const base = frame.path + '::' + (hasKey ? 'k:' + String(key) : 'i:' + idx)
      const seenCount = frame.usedKeys.get(base) || 0
      frame.usedKeys.set(base, seenCount + 1)
      const slot = seenCount === 0 ? base : base + '#' + seenCount
      if (usedSlots) usedSlots.add(slot)
      return slot
    }

    function registerHandler(fn) {
      const hid = 'h_' + handlerSeq
      handlerSeq += 1
      handlers.set(hid, fn)
      return { __h: hid }
    }

    function sanitizeValue(val, depth, allowFn, seen) {
      if (val === undefined) return undefined
      if (propsBytes > MAX_PROPS_BYTES) {
        if (!propsBudgetWarned) {
          propsBudgetWarned = true
          warnings.push('Serialized props budget exceeded')
        }
        return undefined
      }
      if (val === null) {
        return chargePropsBytes(4) ? null : undefined
      }
      const t = typeof val
      if (t === 'string') {
        const s = truncateString(val)
        return chargePropsBytes(s.length + 2) ? s : undefined
      }
      if (t === 'boolean') {
        return chargePropsBytes(5) ? val : undefined
      }
      if (t === 'number') {
        return chargePropsBytes(8) ? (Number.isFinite(val) ? val : null) : undefined
      }
      if (t === 'function') {
        if (!allowFn) return undefined
        return chargePropsBytes(16) ? registerHandler(val) : undefined
      }
      if (t !== 'object') return undefined
      if (val.__liveUiNode === 1) {
        return serializeNode(val, depth + 1, seen)
      }
      if (depth >= MAX_DEPTH) return Array.isArray(val) ? [] : {}
      if (seen.has(val)) return undefined
      seen.add(val)
      try {
        if (Array.isArray(val)) {
          if (!chargePropsBytes(2)) return undefined
          const arr = []
          let limit = val.length
          if (limit > MAX_ARRAY_LEN) {
            limit = MAX_ARRAY_LEN
            if (!arrayLimitWarned) {
              arrayLimitWarned = true
              warnings.push('Array prop truncated to ' + MAX_ARRAY_LEN + ' items')
            }
          }
          for (let i = 0; i < limit; i += 1) {
            if (propsBytes > MAX_PROPS_BYTES) {
              if (!propsBudgetWarned) {
                propsBudgetWarned = true
                warnings.push('Serialized props budget exceeded')
              }
              break
            }
            const item = sanitizeValue(val[i], depth + 1, false, seen)
            if (item !== undefined) arr.push(item)
          }
          return arr
        }
        if (val instanceof Date) {
          const iso = Number.isNaN(val.getTime()) ? null : val.toISOString()
          return chargePropsBytes(iso ? iso.length + 2 : 4) ? iso : undefined
        }
        if (isPlainObject(val)) {
          if (!chargePropsBytes(2)) return undefined
          const obj = {}
          const keys = Object.keys(val)
          let kept = 0
          for (let i = 0; i < keys.length; i += 1) {
            const k = keys[i]
            if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
            if (kept >= MAX_OBJECT_KEYS) {
              if (!objectKeyLimitWarned) {
                objectKeyLimitWarned = true
                warnings.push('Object prop truncated to ' + MAX_OBJECT_KEYS + ' keys')
              }
              break
            }
            if (!chargePropsBytes(k.length + 4)) break
            const isEvtKey = k.length > 2 && k.charCodeAt(0) === 111 && k.charCodeAt(1) === 110 && k.charCodeAt(2) >= 65 && k.charCodeAt(2) <= 90
            const cleaned = sanitizeValue(val[k], depth + 1, isEvtKey, seen)
            if (cleaned !== undefined) {
              obj[k] = cleaned
              kept += 1
            }
          }
          return obj
        }
        return undefined
      } finally {
        seen.delete(val)
      }
    }

    function serializeChildren(list, depth, seen) {
      const out = []
      for (let i = 0; i < list.length; i += 1) {
        const child = list[i]
        if (child === null || child === undefined || typeof child === 'boolean') continue
        if (Array.isArray(child)) {
          const nested = serializeChildren(child, depth, seen)
          for (let j = 0; j < nested.length; j += 1) out.push(nested[j])
          continue
        }
        const t = typeof child
        if (t === 'string') {
          out.push(truncateString(child))
        } else if (t === 'number') {
          out.push(Number.isFinite(child) ? child : String(child))
        } else if (t === 'object' && child.__liveUiNode === 1) {
          const serialized = serializeNode(child, depth + 1, seen)
          if (serialized !== null) out.push(serialized)
        }
      }
      return out
    }

    function serializeNode(node, depth, seen) {
      if (node === null || node === undefined || typeof node === 'boolean') return null
      if (Array.isArray(node)) {
        if (depth > MAX_DEPTH) {
          if (!depthLimitWarned) {
            depthLimitWarned = true
            warnings.push('Tree depth limit exceeded')
          }
          return null
        }
        return { t: 'Fragment', p: {}, c: serializeChildren(node, depth, seen) }
      }
      const t = typeof node
      if (t === 'string') return truncateString(node)
      if (t === 'number') return Number.isFinite(node) ? node : String(node)
      if (t !== 'object' || node.__liveUiNode !== 1) return null
      if (depth > MAX_DEPTH) {
        if (!depthLimitWarned) {
          depthLimitWarned = true
          warnings.push('Tree depth limit exceeded')
        }
        return null
      }
      nodeCount += 1
      if (nodeCount > MAX_NODES) {
        if (!nodeLimitWarned) {
          nodeLimitWarned = true
          warnings.push('Node limit exceeded')
        }
        return null
      }
      const cleanProps = {}
      if (node.props && typeof node.props === 'object') {
        const keys = Object.keys(node.props)
        let kept = 0
        for (let i = 0; i < keys.length; i += 1) {
          const k = keys[i]
          if (k === 'children' || k === '__proto__' || k === 'constructor' || k === 'prototype') continue
          if (kept >= MAX_OBJECT_KEYS) {
            if (!objectKeyLimitWarned) {
              objectKeyLimitWarned = true
              warnings.push('Object prop truncated to ' + MAX_OBJECT_KEYS + ' keys')
            }
            break
          }
          if (!chargePropsBytes(k.length + 4)) break
          const cleaned = sanitizeValue(node.props[k], depth, true, seen)
          if (cleaned !== undefined) {
            cleanProps[k] = cleaned
            kept += 1
          }
        }
      }
      const cleanChildren = serializeChildren(node.children || [], depth, seen)
      return { t: node.type, p: cleanProps, c: cleanChildren }
    }

    const actions = Object.freeze({
      copy(text) {
        if (!inEventHandler) {
          warnings.push('actions.copy ignored outside event handler')
          return false
        }
        if (pendingIntents.length >= MAX_INTENTS) return false
        pendingIntents.push({
          kind: 'copy',
          text: truncateString(String(text === undefined || text === null ? '' : text)),
        })
        return true
      },
      openFile(path, opts) {
        if (!inEventHandler) {
          warnings.push('actions.openFile ignored outside event handler')
          return false
        }
        if (pendingIntents.length >= MAX_INTENTS) return false
        const cleanOpts = {}
        if (opts && typeof opts === 'object') {
          if (typeof opts.line === 'number' && Number.isFinite(opts.line)) cleanOpts.line = Math.trunc(opts.line)
          if (typeof opts.column === 'number' && Number.isFinite(opts.column)) cleanOpts.column = Math.trunc(opts.column)
          if (typeof opts.preview === 'boolean') cleanOpts.preview = opts.preview
        }
        pendingIntents.push({
          kind: 'openFile',
          path: String(path === undefined || path === null ? '' : path).slice(0, 4096),
          opts: cleanOpts,
        })
        return true
      },
      fillPrompt(text) {
        if (!inEventHandler) {
          warnings.push('actions.fillPrompt ignored outside event handler')
          return false
        }
        if (pendingIntents.length >= MAX_INTENTS) return false
        pendingIntents.push({
          kind: 'fillPrompt',
          text: truncateString(String(text === undefined || text === null ? '' : text)),
        })
        return true
      },
    })

    const rt = Object.freeze({
      Fragment: FRAGMENT,
      actions,
      tick() {
        ticks += 1
        if (ticks > MAX_TICKS) {
          throw new Error('Execution step limit exceeded')
        }
      },
      useState(key, initial) {
        const slot = nextSlotKey(key)
        if (!stateMap.has(slot)) {
          const initVal = typeof initial === 'function' ? initial() : initial
          stateMap.set(slot, initVal)
        }
        const value = stateMap.get(slot)
        const setState = function setState(next) {
          const prev = stateMap.get(slot)
          const resolved = typeof next === 'function' ? next(prev) : next
          if (!Object.is(prev, resolved)) {
            stateMap.set(slot, resolved)
            needsRerender = true
            dirty = true
          }
        }
        return [value, setState]
      },
      useReducer(key, reducer, initial, initFn) {
        const slot = nextSlotKey(key)
        if (!stateMap.has(slot)) {
          const initVal = typeof initFn === 'function' ? initFn(initial) : initial
          stateMap.set(slot, initVal)
        }
        const value = stateMap.get(slot)
        const dispatch = function dispatch(action) {
          const prev = stateMap.get(slot)
          const resolved = reducer(prev, action)
          if (!Object.is(prev, resolved)) {
            stateMap.set(slot, resolved)
            needsRerender = true
            dirty = true
          }
        }
        return [value, dispatch]
      },
      useMemo(fn, deps) {
        const slot = nextSlotKey(null)
        const prev = memoMap.get(slot)
        if (prev && Array.isArray(deps) && Array.isArray(prev.deps) && deps.length === prev.deps.length) {
          let same = true
          for (let i = 0; i < deps.length; i += 1) {
            if (!Object.is(deps[i], prev.deps[i])) {
              same = false
              break
            }
          }
          if (same) return prev.value
        }
        const value = fn()
        memoMap.set(slot, { deps: Array.isArray(deps) ? deps.slice() : null, value })
        return value
      },
      useCallback(fn, deps) {
        return rt.useMemo(function () { return fn }, deps)
      },
      useRef(key, initial) {
        const slot = nextSlotKey(key)
        if (!refMap.has(slot)) {
          refMap.set(slot, { current: initial })
        }
        return refMap.get(slot)
      },
      h(type, props) {
        const rawChildren = []
        for (let i = 2; i < arguments.length; i += 1) rawChildren.push(arguments[i])
        if (rawChildren.length === 0 && props && props.children !== undefined) {
          rawChildren.push(props.children)
        }
        const flat = flattenChildren(rawChildren, [])
        if (type === FRAGMENT || type === 'Fragment') {
          return flat
        }
        if (typeof type === 'function') {
          if (componentStack.length >= MAX_COMPONENT_DEPTH) {
            throw new Error('Component recursion depth exceeded')
          }
          const parent = componentStack[componentStack.length - 1]
          const compName = type.name || 'Anon'
          const hasKey = props && props.key !== undefined && props.key !== null
          const countKey = hasKey ? compName + ':k:' + String(props.key) : compName
          const callIdx = parent.childCounts.get(countKey) || 0
          parent.childCounts.set(countKey, callIdx + 1)
          const childPath = parent.path + '/' + countKey + '[' + callIdx + ']'
          componentStack.push({ path: childPath, hookIdx: 0, usedKeys: new Map(), childCounts: new Map() })
          const merged = Object.assign({}, props || {})
          if (flat.length === 1) merged.children = flat[0]
          else if (flat.length > 1) merged.children = flat
          try {
            return type(merged)
          } finally {
            componentStack.pop()
          }
        }
        return { __liveUiNode: 1, type: String(type), props: props || null, children: flat }
      },
    })

    function render(isRepaired) {
      let pass = 0
      let tree = null
      let finalUsedSlots = null
      do {
        needsRerender = false
        handlers = new Map()
        handlerSeq = 0
        nodeCount = 0
        nodeLimitWarned = false
        depthLimitWarned = false
        propsBytes = 0
        arrayLimitWarned = false
        objectKeyLimitWarned = false
        propsBudgetWarned = false
        usedSlots = new Set()
        componentStack = [{ path: 'root', hookIdx: 0, usedKeys: new Map(), childCounts: new Map() }]
        try {
          const raw = currentFn(rt)
          tree = serializeNode(raw, 0, new WeakSet())
          finalUsedSlots = usedSlots
        } finally {
          componentStack = []
          usedSlots = null
        }
        pass += 1
      } while (needsRerender && pass < MAX_SYNC_PASSES)
      if (!isRepaired && finalUsedSlots) {
        pruneMap(stateMap, finalUsedSlots)
        pruneMap(memoMap, finalUsedSlots)
        pruneMap(refMap, finalUsedSlots)
      }
      return tree
    }

    return {
      update(fn, repaired) {
        if (typeof fn !== 'function') {
          throw new Error('Compiled code did not produce a function')
        }
        ticks = 0
        pendingIntents = []
        warnings = []
        inEventHandler = false
        currentFn = fn
        lastRepaired = Boolean(repaired)
        const tree = render(lastRepaired)
        return {
          tree,
          stateCount: stateMap.size,
          dirty,
          warnings,
          intents: [],
        }
      },
      dispatch(handlerId, value) {
        if (!currentFn) {
          throw new Error('Sandbox instance not initialized')
        }
        ticks = 0
        pendingIntents = []
        warnings = []
        inEventHandler = false
        const handler = handlers.get(handlerId)
        if (typeof handler === 'function') {
          inEventHandler = true
          try {
            handler(value)
          } finally {
            inEventHandler = false
          }
        }
        const tree = render(lastRepaired)
        return {
          tree,
          stateCount: stateMap.size,
          dirty,
          warnings,
          intents: pendingIntents,
        }
      },
      reset() {
        ticks = 0
        pendingIntents = []
        warnings = []
        inEventHandler = false
        stateMap.clear()
        memoMap.clear()
        refMap.clear()
        handlers.clear()
        dirty = false
        const tree = currentFn ? render(lastRepaired) : null
        return {
          tree,
          stateCount: stateMap.size,
          dirty,
          warnings,
          intents: [],
        }
      },
    }
  }
})()
