import { isDeepStrictEqual } from 'node:util'

export const HOME_TOKEN = '{{$HOME}}'
const MASKED = '••••••'
const MAX_DIFF_ENTRIES = 80
const MAX_TEXT_DIFF_LINES = 200
const MAX_LCS_CELLS = 250000
const TEXT_DIFF_CONTEXT = 3

export function isPlainObject(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function deepEqual(a, b) {
  return isDeepStrictEqual(a, b)
}

export function mergeLayers(under, over) {
  if (!isPlainObject(under) || !isPlainObject(over)) return structuredClone(over)
  const merged = structuredClone(under)
  for (const [key, value] of Object.entries(over)) {
    if (value === undefined) continue
    merged[key] = Object.hasOwn(merged, key) ? mergeLayers(merged[key], value) : structuredClone(value)
  }
  return merged
}

export function normalizeHomePaths(value, homeDir) {
  if (!homeDir) return value
  const cleanHome = homeDir.replace(/[\\/]+$/, '')
  if (!cleanHome) return value
  const walk = node => {
    if (typeof node === 'string') {
      if (node === cleanHome) return HOME_TOKEN
      if (node.startsWith(`${cleanHome}/`) || node.startsWith(`${cleanHome}\\`)) {
        return `${HOME_TOKEN}${node.slice(cleanHome.length)}`
      }
      return node
    }
    if (Array.isArray(node)) return node.map(walk)
    if (isPlainObject(node)) {
      const out = {}
      for (const [key, entry] of Object.entries(node)) out[key] = walk(entry)
      return out
    }
    return node
  }
  return walk(value)
}

export function expandHomePaths(value, homeDir) {
  if (!homeDir) return value
  const cleanHome = homeDir.replace(/[\\/]+$/, '')
  if (!cleanHome) return value
  const walk = node => {
    if (typeof node === 'string') {
      if (node === HOME_TOKEN) return cleanHome
      if (node.startsWith(`${HOME_TOKEN}/`) || node.startsWith(`${HOME_TOKEN}\\`)) {
        return `${cleanHome}${node.slice(HOME_TOKEN.length)}`
      }
      return node
    }
    if (Array.isArray(node)) return node.map(walk)
    if (isPlainObject(node)) {
      const out = {}
      for (const [key, entry] of Object.entries(node)) out[key] = walk(entry)
      return out
    }
    return node
  }
  return walk(value)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function normalizeHomePathsInText(text, homeDir) {
  if (typeof text !== 'string' || !homeDir) return text
  const cleanHome = homeDir.replace(/[\\/]+$/, '')
  if (!cleanHome) return text
  const variants = new Set([cleanHome])
  if (cleanHome.includes('\\')) {
    variants.add(cleanHome.replaceAll('\\', '\\\\'))
    variants.add(cleanHome.replaceAll('\\', '/'))
  }
  const ordered = [...variants].toSorted((a, b) => b.length - a.length)
  const pattern = ordered.map(escapeRegExp).join('|')
  const re = new RegExp(`(^|[\\s"'=:(\\[,\`{])(${pattern})(?=$|[\\s"'\\)\\],}\`/\\\\])`, 'g')
  return text.replace(re, (_, prefix) => `${prefix}${HOME_TOKEN}`)
}

export function expandHomePathsInText(text, homeDir) {
  if (typeof text !== 'string' || !homeDir) return text
  const cleanHome = homeDir.replace(/[\\/]+$/, '')
  if (!cleanHome) return text
  const escapedWinHome = cleanHome.includes('\\') ? cleanHome.replaceAll('\\', '\\\\') : cleanHome
  const re = new RegExp(`(^|[\\s"'=:(\\[,\`{])${escapeRegExp(HOME_TOKEN)}(?=$|[\\s"'\\)\\],}\`/\\\\])`, 'g')
  return text.replace(re, (match, prefix, offset, full) => {
    const after = full.slice(offset + match.length)
    const useEscaped = cleanHome.includes('\\') && (prefix === '"' || after.startsWith('\\\\'))
    return `${prefix}${useEscaped ? escapedWinHome : cleanHome}`
  })
}

export function collectSecretPaths(schema, value) {
  const paths = []
  const walk = (node, current, path) => {
    if (!node) return
    if (node.meta?.role === 'secret') {
      if (current !== undefined) paths.push(path)
      return
    }
    switch (node.type) {
      case 'object': {
        const dict = node.dict ?? {}
        if (!isPlainObject(current)) return
        for (const [key, child] of Object.entries(dict)) {
          walk(child, current[key], [...path, key])
        }
        return
      }
      case 'dict': {
        if (!isPlainObject(current)) return
        for (const [key, entry] of Object.entries(current)) {
          walk(node.inner, entry, [...path, key])
        }
        return
      }
      case 'array': {
        if (!Array.isArray(current)) return
        current.forEach((entry, index) => walk(node.inner, entry, [...path, String(index)]))
        return
      }
      case 'union':
      case 'intersect': {
        for (const child of node.list ?? []) walk(child, current, path)
        return
      }
      case 'transform': {
        walk(node.inner, current, path)
        return
      }
      default:
        return
    }
  }
  walk(schema, value, [])
  const unique = new Map()
  for (const path of paths) unique.set(JSON.stringify(path), path)
  return [...unique.values()]
}

function deleteAtPath(root, path) {
  if (path.length === 0) return undefined
  const [head, ...rest] = path
  if (Array.isArray(root)) {
    const idx = Number(head)
    if (!Number.isInteger(idx) || idx < 0 || idx >= root.length) return root
    const next = [...root]
    if (rest.length === 0) next[idx] = undefined
    else next[idx] = deleteAtPath(root[idx], rest)
    return next
  }
  if (!isPlainObject(root) || !Object.hasOwn(root, head)) return root
  const next = { ...root }
  if (rest.length === 0) delete next[head]
  else {
    const child = deleteAtPath(root[head], rest)
    if (child === undefined) delete next[head]
    else next[head] = child
  }
  return next
}

export function getAtPath(root, path) {
  let cursor = root
  for (const segment of path) {
    if (cursor === null || cursor === undefined) return undefined
    if (Array.isArray(cursor)) {
      const idx = Number(segment)
      if (!Number.isInteger(idx) || idx < 0 || idx >= cursor.length) return undefined
      cursor = cursor[idx]
    } else if (isPlainObject(cursor) && Object.hasOwn(cursor, segment)) {
      cursor = cursor[segment]
    } else {
      return undefined
    }
  }
  return cursor
}

export function setAtPath(root, path, value) {
  if (path.length === 0) return value
  const [head, ...rest] = path
  if (Array.isArray(root)) {
    const idx = Number(head)
    if (!Number.isInteger(idx) || idx < 0 || idx >= root.length) return root
    const next = [...root]
    next[idx] = rest.length === 0 ? value : setAtPath(root[idx], rest, value)
    return next
  }
  const next = isPlainObject(root) ? { ...root } : {}
  next[head] = rest.length === 0 ? value : setAtPath(next[head], rest, value)
  return next
}

export function stripSecretsBySchema(schema, value) {
  const secretPaths = collectSecretPaths(schema, value)
  let cleaned = structuredClone(value)
  for (const path of secretPaths) {
    cleaned = deleteAtPath(cleaned, path)
  }
  return {
    value: cleaned === undefined ? {} : cleaned,
    secretPaths,
  }
}

export function restorePreservedSecrets(nextValue, currentValue, secretPaths) {
  let merged = structuredClone(nextValue)
  let preservedCount = 0
  for (const path of secretPaths ?? []) {
    if (!Array.isArray(path) || path.length === 0) continue
    if (getAtPath(merged, path) !== undefined) continue
    const existing = getAtPath(currentValue, path)
    if (existing !== undefined) {
      merged = setAtPath(merged, path, structuredClone(existing))
      preservedCount++
    }
  }
  return { value: merged, preservedCount }
}

function summarizeLeaf(value, isSecret) {
  if (isSecret) return MASKED
  if (value === undefined) return undefined
  if (value === null || typeof value === 'boolean' || typeof value === 'number') return String(value)
  if (typeof value === 'string') {
    if (value.length <= 96) return JSON.stringify(value)
    return `${JSON.stringify(value.slice(0, 92))}… (${value.length} chars)`
  }
  if (Array.isArray(value)) {
    const json = JSON.stringify(value)
    if (json.length <= 96) return json
    return `[${value.length} items]`
  }
  const json = JSON.stringify(value)
  if (json.length <= 96) return json
  return `{${Object.keys(value).length} keys}`
}

export function diffValues(before, after, secretPaths = []) {
  const secretSet = new Set(secretPaths.map(path => path.join('.')))
  const containsSecret = new Set(secretPaths.flatMap(path => path.map((_, i) => path.slice(0, i).join('.'))))
  const changes = []
  let truncated = 0

  const record = entry => {
    if (changes.length < MAX_DIFF_ENTRIES) changes.push(entry)
    else truncated++
  }

  const walk = (left, right, path) => {
    if (deepEqual(left, right)) return
    const joined = path.join('.')
    const isSecret = secretSet.has(joined)
    if (!isSecret && isPlainObject(left) && isPlainObject(right)) {
      const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].toSorted()
      for (const key of keys) {
        const hasLeft = Object.hasOwn(left, key)
        const hasRight = Object.hasOwn(right, key)
        const childPath = [...path, key]
        const childJoined = childPath.join('.')
        const childSecret = secretSet.has(childJoined) || containsSecret.has(childJoined)
        if (!hasLeft && hasRight) {
          record({
            path: childJoined,
            kind: 'add',
            after: summarizeLeaf(right[key], childSecret),
          })
        } else if (hasLeft && !hasRight) {
          record({
            path: childJoined,
            kind: 'remove',
            before: summarizeLeaf(left[key], childSecret),
          })
        } else {
          walk(left[key], right[key], childPath)
        }
      }
      return
    }
    if (containsSecret.has(joined)) {
      record({ path: joined || '$', kind: 'change', before: MASKED, after: MASKED })
    } else if (left === undefined) {
      record({ path: joined || '$', kind: 'add', after: summarizeLeaf(right, isSecret) })
    } else if (right === undefined) {
      record({ path: joined || '$', kind: 'remove', before: summarizeLeaf(left, isSecret) })
    } else {
      record({
        path: joined || '$',
        kind: 'change',
        before: summarizeLeaf(left, isSecret),
        after: summarizeLeaf(right, isSecret),
      })
    }
  }

  walk(before, after, [])
  return { changes, truncated }
}

export function diffTables(beforeTables, afterTables, mode = 'merge') {
  const tableNames = [...new Set([...Object.keys(beforeTables ?? {}), ...Object.keys(afterTables ?? {})])].toSorted()
  const details = []
  let added = 0
  let modified = 0
  let removed = 0
  let truncated = 0
  const pushDetail = entry => {
    if (details.length < MAX_DIFF_ENTRIES) details.push(entry)
    else truncated++
  }
  for (const table of tableNames) {
    const left = beforeTables?.[table] ?? {}
    const right = afterTables?.[table] ?? {}
    const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].toSorted()
    for (const key of keys) {
      const hasLeft = Object.hasOwn(left, key)
      const hasRight = Object.hasOwn(right, key)
      if (!hasLeft && hasRight) {
        added++
        pushDetail({ path: `${table}.${key}`, kind: 'add', after: summarizeLeaf(right[key], false) })
      } else if (hasLeft && !hasRight) {
        if (mode === 'replace') {
          removed++
          pushDetail({ path: `${table}.${key}`, kind: 'remove', before: summarizeLeaf(left[key], false) })
        }
      } else if (!deepEqual(left[key], right[key])) {
        modified++
        if (isPlainObject(left[key]) && isPlainObject(right[key])) {
          const nested = diffValues(left[key], right[key])
          for (const entry of nested.changes) {
            const suffix = entry.path === '$' ? '' : `.${entry.path}`
            pushDetail({ ...entry, path: `${table}.${key}${suffix}` })
          }
          truncated += nested.truncated
        } else {
          pushDetail({
            path: `${table}.${key}`,
            kind: 'change',
            before: summarizeLeaf(left[key], false),
            after: summarizeLeaf(right[key], false),
          })
        }
      }
    }
  }
  return { added, modified, removed, changes: details, truncated }
}

function splitDiffLines(before, after) {
  const rawLeft = before === '' || before == null ? [] : String(before).replace(/\r\n?/g, '\n').split('\n')
  const rawRight = after === '' || after == null ? [] : String(after).replace(/\r\n?/g, '\n').split('\n')
  const leftTrailing = rawLeft.length > 0 && rawLeft.at(-1) === ''
  const rightTrailing = rawRight.length > 0 && rawRight.at(-1) === ''
  if (leftTrailing && rightTrailing) {
    rawLeft.pop()
    rawRight.pop()
  } else if (leftTrailing && rawRight.length === 0) {
    rawLeft.pop()
  } else if (rightTrailing && rawLeft.length === 0) {
    rawRight.pop()
  }
  return { left: rawLeft, right: rawRight }
}

export function diffText(before, after) {
  if (before === after) return { added: 0, removed: 0, lines: [], truncated: 0 }
  const { left, right } = splitDiffLines(before, after)

  let start = 0
  const prefixLimit = Math.min(left.length, right.length)
  while (start < prefixLimit && left[start] === right[start]) start++
  let hiL = left.length
  let hiR = right.length
  while (hiL > start && hiR > start && left[hiL - 1] === right[hiR - 1]) {
    hiL--
    hiR--
  }

  const ops = []
  for (let i = 0; i < start; i++) {
    ops.push({ kind: 'context', line: left[i], oldLine: i + 1, newLine: i + 1 })
  }

  const m = hiL - start
  const n = hiR - start
  let added = 0
  let removed = 0

  if (m === 0 && n > 0) {
    for (let j = 0; j < n; j++) {
      ops.push({ kind: 'add', line: right[start + j], oldLine: null, newLine: start + j + 1 })
      added++
    }
  } else if (n === 0 && m > 0) {
    for (let i = 0; i < m; i++) {
      ops.push({ kind: 'remove', line: left[start + i], oldLine: start + i + 1, newLine: null })
      removed++
    }
  } else if (m > 0 && n > 0) {
    if (m * n <= MAX_LCS_CELLS) {
      const stride = n + 1
      const dp = new Uint32Array((m + 1) * stride)
      for (let i = m - 1; i >= 0; i--) {
        const lineL = left[start + i]
        const rowOff = i * stride
        const nextRow = (i + 1) * stride
        for (let j = n - 1; j >= 0; j--) {
          dp[rowOff + j] = lineL === right[start + j]
            ? dp[nextRow + j + 1] + 1
            : Math.max(dp[nextRow + j], dp[rowOff + j + 1])
        }
      }
      let i = 0
      let j = 0
      while (i < m && j < n) {
        if (left[start + i] === right[start + j]) {
          ops.push({ kind: 'context', line: left[start + i], oldLine: start + i + 1, newLine: start + j + 1 })
          i++
          j++
        } else if (dp[(i + 1) * stride + j] >= dp[i * stride + j + 1]) {
          ops.push({ kind: 'remove', line: left[start + i], oldLine: start + i + 1, newLine: null })
          removed++
          i++
        } else {
          ops.push({ kind: 'add', line: right[start + j], oldLine: null, newLine: start + j + 1 })
          added++
          j++
        }
      }
      while (i < m) {
        ops.push({ kind: 'remove', line: left[start + i], oldLine: start + i + 1, newLine: null })
        removed++
        i++
      }
      while (j < n) {
        ops.push({ kind: 'add', line: right[start + j], oldLine: null, newLine: start + j + 1 })
        added++
        j++
      }
    } else {
      for (let i = 0; i < m; i++) {
        ops.push({ kind: 'remove', line: left[start + i], oldLine: start + i + 1, newLine: null })
        removed++
      }
      for (let j = 0; j < n; j++) {
        ops.push({ kind: 'add', line: right[start + j], oldLine: null, newLine: start + j + 1 })
        added++
      }
    }
  }

  for (let i = hiL; i < left.length; i++) {
    ops.push({ kind: 'context', line: left[i], oldLine: i + 1, newLine: hiR + (i - hiL) + 1 })
  }

  const clusters = []
  let idx = 0
  while (idx < ops.length) {
    if (ops[idx].kind === 'context') {
      idx++
      continue
    }
    const cStart = idx
    while (idx < ops.length && ops[idx].kind !== 'context') idx++
    clusters.push({ start: cStart, end: idx })
  }

  const windows = []
  for (const cluster of clusters) {
    const winStart = Math.max(0, cluster.start - TEXT_DIFF_CONTEXT)
    const winEnd = Math.min(ops.length, cluster.end + TEXT_DIFF_CONTEXT)
    const prev = windows.at(-1)
    if (prev && winStart <= prev.end + 1) prev.end = Math.max(prev.end, winEnd)
    else windows.push({ start: winStart, end: winEnd })
  }

  const hunkLines = []
  for (let w = 0; w < windows.length; w++) {
    const win = windows[w]
    if ((w === 0 && win.start > 0) || w > 0) {
      hunkLines.push({ kind: 'gap', line: '...', oldLine: null, newLine: null })
    }
    for (let k = win.start; k < win.end; k++) hunkLines.push(ops[k])
  }
  if (windows.length > 0 && windows.at(-1).end < ops.length) {
    hunkLines.push({ kind: 'gap', line: '...', oldLine: null, newLine: null })
  }

  return {
    added,
    removed,
    lines: hunkLines.slice(0, MAX_TEXT_DIFF_LINES),
    truncated: Math.max(0, hunkLines.length - MAX_TEXT_DIFF_LINES),
  }
}
