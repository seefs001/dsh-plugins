import React from 'react'
import { MOD_KEY } from './primary-action.js'

const UNDO_TTL_MS = 5000
const UNDO_MAX = 10

export function useUndoQueue({ execOp, getTaskVersion, showToast, t }) {
  const stackRef = React.useRef([])
  const busyRef = React.useRef(false)
  const seqRef = React.useRef(0)

  const pruneExpired = React.useCallback(() => {
    const now = Date.now()
    stackRef.current = stackRef.current.filter(item => item.expiresAt > now)
  }, [])

  const runEntry = React.useCallback(async entry => {
    if (!entry || busyRef.current) return false
    busyRef.current = true
    try {
      let ok = false
      if (typeof entry.onUndo === 'function') {
        ok = (await entry.onUndo()) !== false
      } else if (entry.undoOp) {
        let op = entry.undoOp
        if (op.taskId && typeof getTaskVersion === 'function' && Object.hasOwn(op, 'expectedVersion')) {
          const latest = getTaskVersion(op.taskId)
          if (Number.isFinite(latest)) op = { ...op, expectedVersion: latest }
        }
        const res = await execOp(op)
        ok = Boolean(res?.ok)
        if (!ok && res?.message) showToast(`${t('opFailed')}: ${res.message}`, 'error')
      }
      if (ok) showToast(entry.undoneText || t('undoDoneToast'))
      return ok
    } finally {
      busyRef.current = false
    }
  }, [execOp, getTaskVersion, showToast, t])

  const triggerUndoById = React.useCallback(id => {
    pruneExpired()
    const idx = stackRef.current.findIndex(item => item.id === id)
    if (idx < 0) return false
    const [entry] = stackRef.current.splice(idx, 1)
    void runEntry(entry)
    return true
  }, [pruneExpired, runEntry])

  const triggerLatestUndo = React.useCallback(() => {
    pruneExpired()
    if (stackRef.current.length === 0) return false
    const entry = stackRef.current.pop()
    void runEntry(entry)
    return true
  }, [pruneExpired, runEntry])

  const pushUndo = React.useCallback(({ label, undoOp = null, onUndo = null, undoneText = null }) => {
    pruneExpired()
    seqRef.current += 1
    const id = seqRef.current
    const entry = {
      id,
      label,
      undoOp,
      onUndo,
      undoneText,
      expiresAt: Date.now() + UNDO_TTL_MS,
    }
    stackRef.current.push(entry)
    if (stackRef.current.length > UNDO_MAX) {
      stackRef.current.splice(0, stackRef.current.length - UNDO_MAX)
    }
    showToast(label, 'success', {
      holdMs: UNDO_TTL_MS,
      actions: [{
        label: `${t('undoBtn')} (${MOD_KEY}Z)`,
        onClick: () => { triggerUndoById(id) },
      }],
    })
    return id
  }, [pruneExpired, showToast, t, triggerUndoById])

  const hasUndo = React.useCallback(() => {
    pruneExpired()
    return stackRef.current.length > 0
  }, [pruneExpired])

  return { pushUndo, triggerLatestUndo, hasUndo }
}
