import React from 'react'
import { writeClipboard } from '@deepseek-ai/dsh-client-ui-primitives'

export { React }
export const hostRequire = require
let ReactDOM = null
try { ReactDOM = require('react-dom') } catch {}
let virtualMod = null
try { virtualMod = require('@tanstack/react-virtual') } catch {}
export const useVirtualizer = typeof virtualMod?.useVirtualizer === 'function' ? virtualMod.useVirtualizer : null
let dockkitMod = null
try { dockkitMod = require('@deepseek-ai/dsh-client-ui-dockkit') } catch {}
export { ReactDOM, dockkitMod }

export const h = React.createElement

export const memo = typeof React.memo === 'function' ? React.memo : fn => fn

export const EMPTY_ARR = Object.freeze([])

export const EMPTY_SUBCOUNTS = Object.freeze({ total: 0, done: 0 })

export const EMPTY_IDLE_RT = Object.freeze({ state: 'idle', sessionId: null })

export async function copyToClipboard(text) {
  if (typeof writeClipboard === 'function') {
    try { return (await writeClipboard(text)) !== false } catch {}
  }
  if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {}
  }
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
  const active = document.activeElement
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.left = '-9999px'
  try {
    document.body.appendChild(area)
    area.select()
    return Boolean(document.execCommand('copy'))
  } catch {
    return false
  } finally {
    area.remove()
    if (typeof HTMLElement !== 'undefined' && active instanceof HTMLElement) active.focus({ preventScroll: true })
  }
}

export const NS = 'task-board-page'

export const PREFS_KEY = 'dsh-task-board.prefs.v3'

export const PREV_PREFS_KEY = 'dsh-task-board.prefs.v2'

export const MIGRATED_PREF_KEYS = ['projectFilter', 'layout', 'groupBy', 'subGroupBy', 'sortBy', 'collapsedCols']

export const VALID_LAYOUTS = ['board', 'list', 'focus', 'routines']

export const VALID_ROUTINE_SORTS = ['smart', 'overdue', 'recent', 'title']

export const VIEW_LIMITS = {
  board: { open: 24, closed: 8, step: 20 },
  swim: { open: 6, closed: 4, step: 12 },
  list: { open: 12, closed: 8, step: 20 },
  focus: { closed: 15, step: 20 },
}

export const CADENCE_PRESETS = [null, 1, 3, 7, 14, 30]

export const DAY_MS = 86_400_000

export const STARTER_ROUTINES = {
  zh: [
    {
      key: 'perf',
      title: '优化最近新增的代码性能',
      description: '检查最近新增的提交与变更，排查热路径中的冗余计算、重复渲染、低效 I/O 或内存分配，给出实测对比后落地安全优化。',
      cadenceDays: 7,
      priority: 'medium',
    },
    {
      key: 'review',
      title: '审查近期改动的质量与边界隐患',
      description: '回看最近一周的改动，重点核对错误处理、空值与并发边界、权限校验及状态一致性，列出真实问题并逐项修复。',
      cadenceDays: 7,
      priority: 'medium',
    },
    {
      key: 'cleanup',
      title: '清理死代码与文档同步检查',
      description: '扫描近期改动涉及的模块，清理未使用的导出、废弃分支与过时配置，并核对 README 与协作文档是否与当前实现一致。',
      cadenceDays: 14,
      priority: 'low',
    },
  ],
  en: [
    {
      key: 'perf',
      title: 'Optimize recently added code performance',
      description: 'Inspect recent commits for redundant work on hot paths, extra re-renders, slow I/O, or avoidable allocations. Measure before and after, then land safe optimizations.',
      cadenceDays: 7,
      priority: 'medium',
    },
    {
      key: 'review',
      title: 'Audit recent changes for edge cases and quality',
      description: 'Review the past week of changes for error handling, null and concurrency edge cases, permission checks, and state consistency. Report concrete issues and fix them.',
      cadenceDays: 7,
      priority: 'medium',
    },
    {
      key: 'cleanup',
      title: 'Clean up dead code and sync documentation',
      description: 'Scan recently touched modules for unused exports, stale branches, or obsolete config, and check that README and team docs match current behavior.',
      cadenceDays: 14,
      priority: 'low',
    },
  ],
}

export const STAGE_CATEGORIES = ['unstarted', 'started', 'completed', 'cancelled']

export const STALE_GATES = ['off', 'warn', 'block']

export const PRESET_EVIDENCE_KINDS = ['check', 'runtime_verify', 'merge', 'staging_preview', 'staging_verify']

export const EVIDENCE_KIND_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/

export const MAX_REQUIRED_EVIDENCES = 8

export const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low', 'none']

export const PRIORITY_SCORE = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }

export const STAGE_COLORS = ['#6b7280', '#4f46e5', '#0891b2', '#16a34a', '#d97706', '#ea580c', '#dc2626', '#7c3aed', '#db2777']

export const LABEL_COLORS = ['#7c3aed', '#4f46e5', '#0284c7', '#059669', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#475569']

export const RUNTIME_RANK = { needs_attention: 3, running: 2, ready: 1, idle: 0 }

export const TRIAGE_RANK = { needs_attention: 3, ready: 2, running: 1, idle: 0 }

export const isErrorRuntime = rt => Boolean(rt && rt.state === 'needs_attention' && (rt.reason === 'error' || rt.reason === 'interrupted'))

export const isLiveAttentionRuntime = rt => Boolean(rt && rt.state === 'needs_attention' && (rt.reason === 'approval' || rt.reason === 'question'))

export const runtimeRankOf = rt => (isErrorRuntime(rt) ? 4 : (RUNTIME_RANK[rt?.state] ?? 0))

export const triageRankOf = rt => (isErrorRuntime(rt) ? 4 : (TRIAGE_RANK[rt?.state] ?? 0))

let mdLabelsCache = { key: '', value: null }

export const markdownLabels = t => {
  const key = `${t('mdCopyCode')}|${t('mdFootnotes')}`
  if (mdLabelsCache.key !== key) {
    mdLabelsCache = {
      key,
      value: {
        code: {
          copyLabel: t('mdCopyCode'),
          copiedLabel: t('mdCopiedCode'),
          toolbarLabels: { codeLabel: t('mdCodeLabel'), wrapLabel: t('mdWrap'), unwrapLabel: t('mdUnwrap') },
        },
        footnotes: t('mdFootnotes'),
      },
    }
  }
  return mdLabelsCache.value
}
