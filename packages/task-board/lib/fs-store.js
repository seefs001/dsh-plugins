import { watch } from 'node:fs'
import { mkdir, readdir, readFile, stat, unlink } from 'node:fs/promises'
import { basename, dirname, join, relative, sep } from 'node:path'
import {
  assertRealpathWithin,
  canonicalizeNearest,
  createEchoSuppressor,
  getDshHomeDir,
  isProtectedReadOnlyPath,
  isWithinDir,
  safePathSegment,
  sha256,
  writeFileAtomic,
} from './dsh-fs.js'
import {
  DEFAULT_PROJECT_ID,
  EVIDENCE_ATTACHMENT_KINDS,
  EVIDENCE_KIND_RE,
  GITHUB_SUBTYPES,
  LINK_KINDS,
  MAX_ACTIVE_TASKS,
  MAX_ATTACHMENTS_PER_EVIDENCE,
  MAX_CADENCE_DAYS,
  MAX_DEPENDS_ON_PER_TASK,
  MAX_DESC_BYTES,
  MAX_EVIDENCE_SUMMARY_LEN,
  MAX_EVIDENCE_URI_LEN,
  MAX_EVIDENCES_PER_TASK,
  MAX_KICKOFF_TEMPLATE_BYTES,
  MAX_LABELS,
  MAX_LINK_REF_LEN,
  MAX_LINK_TITLE_LEN,
  MAX_LINKS_PER_TASK,
  MAX_NAME_LEN,
  MAX_NOTE_BYTES,
  MAX_NOTES_PER_TASK,
  MAX_PROJECTS,
  MAX_REQUIRED_EVIDENCES,
  MAX_ROUTINES,
  MAX_SESSIONS_PER_TASK,
  MAX_STAGES,
  MAX_TITLE_LEN,
  ARTIFACT_ID_RE,
  OpError,
  PRIORITIES,
  STAGE_CATEGORIES,
  STALE_GATES,
  TURN_END_MOVES,
  allocateTaskNumber,
  createInitialState,
  defaultStageForProject,
  detectDependencyCycle,
  getSessionStaleStatus,
  inferGithubSubtype,
  isClosedCategory,
  labelsForProject,
  missingRequiredEvidences,
  wouldCycleParent,
  sessionTitleSnapshots,
  normalizeCadenceDays,
  normalizeCwd,
  normalizeGenerateModel,
  normalizeKickoffTemplate,
  normalizeTurnEndMove,
  resolveNextSpecRevisions,
  normalizeRoutineModel,
  normalizeState,
  pruneState,
  resolveProject,
  resolveRoutine,
  resolveStage,
  resolveTask,
  resolveTurnEndMove,
  sortStages,
  stageKeyOf,
  stagesForProject,
  taskIdentifier,
} from './state.js'

const WATCH_DEBOUNCE_MS = 120
const MAX_CREATED_LOG = 200
const NUMBER_RE = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/
const YAML_KEY_RE = /^([a-zA-Z0-9_.-]+|"[^"\\]*(?:\\.[^"\\]*)*"|'[^']*(?:''[^']*)*')\s*:(?:\s+(.*)|\s*)$/
const KEY_RE = /^[A-Z][A-Z0-9_]{1,11}$/
const COLOR_RE = /^#[0-9a-f]{6}$/i
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const SAFE_ENTITY_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$/
const TASK_MD_RE = /^([A-Z][A-Z0-9_]{1,11})-([1-9][0-9]{0,14})\.md$/
const TASK_NOTES_RE = /^([A-Z][A-Z0-9_]{1,11})-([1-9][0-9]{0,14})\.notes\.jsonl$/
const DRAFT_TASK_RE = /^new-([a-zA-Z0-9][a-zA-Z0-9._-]{0,80})\.md$/
const SESSION_JSON_RE = /^([a-zA-Z0-9._-]{1,120})\.json$/
const ROUTINE_MD_RE = /^([a-zA-Z0-9][a-zA-Z0-9._-]{0,119})\.md$/
const COS_WORKER_NOTE_REL_RE = /^chief-of-staff\/desks\/([a-z0-9][a-z0-9_-]{0,47})\/worker-notes\/([A-Za-z0-9][A-Za-z0-9._-]{0,127}\.md)$/
const COS_WIKI_REL_RE = /^chief-of-staff\/desks\/[a-z0-9][a-z0-9_-]{0,47}\/wiki(?:\/|$)/

export const BOARD_SCHEMA_MD = [
  '# board/_SCHEMA.md (read-only)',
  '',
  'Layout:',
  '- `schema/projects.yaml` [rw] - projects: `{ id, key (^[A-Z][A-Z0-9_]{1,11}$), name, color, cwd, nextNumber, staleGate? (off|warn|block, default block), requiredEvidences? (string[], max 8), version }`',
  '- `schema/stages.yaml` [rw] - global (`projectId: null`) & per-project stages: `{ id, projectId, name, category (unstarted|started|completed|cancelled), color, position, collapsedByDefault, version }`',
  '- `schema/labels.yaml` [rw] - global & per-project labels: `{ id, projectId, name, color, version }`',
  '- `schema/settings.yaml` [rw] - `{ turnEndMove: "off"|"waiting"|"review", autoMoveToReviewOnTurnEnd?: boolean, kickoffPromptTemplate?: string, generateModel?: { provider, model, reasoningEffort? }, generateSubtasks?: boolean, snapshotPatchOnReview?: boolean }`',
  '- `schema/assets.json` [ro] - image attachment metadata registry (`ctx.attachments`, max 400)',
  '- `patches/<KEY>-<N>-<seq>.patch` [ro] - immutable task patch snapshots created via Task Board',
  '- `tasks/<KEY>-<N>.md` [rw] - one task per file (YAML frontmatter + Markdown spec; inline images reference `/task-board/asset?id=<attachmentId>`)',
  '- `tasks/<KEY>-<N>.notes.jsonl` [rw] - notes (max 20/task; editable/deletable by `id`): `{"id":"nte_...","ts":...,"author":"agent","sessionId":"...","body":"..."}`',
  '- `tasks/new-<slug>.md` [create-only] - omit `rev`, `uid`, `id`; host allocates `nextNumber` and assigns canonical `<KEY>-<N>.md`',
  '- `tasks/_created.jsonl` [ro] - recent draft-to-canonical rename records (max 200)',
  '- `routines/<id>.md` [rw] - reusable routine templates (YAML frontmatter + Markdown description; omit `rev` on create, keep `rev` intact on edits; max 100 routines)',
  '- `sessions/<sessionId>.json` [rw] - `{ "activeTaskId": "tsk_...", "boundSpecRev": 1, "warnEmitted": false, "updatedAt": 1765159000000 }` (max 400 sessions)',
  '- Read-only live session runtime lives at `~/.dsh/ro/board/runtime.json` (includes active task `binding` with `specRev`, `publishedSpecRev`, `boundSpecRev`, `stale`, `staleGate`, `warnEmitted`)',
  '',
  'Task file template (keep key order; omit null optional fields):',
  '```markdown',
  '---',
  'rev: 1',
  'uid: tsk_01j9x7k2',
  'id: PROJ-12',
  'project: prj_proj',
  'title: Short imperative title',
  'stage: stg_in_progress',
  'priority: medium',
  'position: 1000',
  'labels: [lbl_backend, lbl_sync]',
  'parent: tsk_01j9x700',
  'dependsOn: [tsk_01j9x6aa]',
  'dueAt: 2026-12-20',
  'primarySessionId: s_91c',
  'sessionIds: [s_91c]',
  'specRev: 2',
  'publishedSpecRev: 2',
  'links:',
  '  - id: lnk_01',
  '    kind: artifact',
  '    ref: art_04',
  '    title: Rollout brief',
  '    addedAt: 1765159000000',
  'evidences:',
  '  - id: evd_01',
  '    kind: check',
  '    summary: pnpm run check passed',
  '    uri: logs/check.txt',
  '    author: agent',
  '    verifiedAt: 1765159100000',
  'createdAt: 1765150000000',
  'updatedAt: 1765159000000',
  '---',
  '',
  'Markdown specification here.',
  '```',
  '',
  'Rules:',
  '- `priority`: `urgent | high | medium | low | none`.',
  '- `stage`: stage ID or exact stage name within the task\'s project/global stages (`category` is one of `unstarted | started | completed | cancelled`; there is no `backlog` category).',
  '- `uid` is immutable; changing `project` or renaming a project `key` causes the host to rename `<KEY>-<N>.md` while keeping `uid`, `parent`, `dependsOn`, `sessionIds`, and `assets` intact.',
  '- `dependsOn[]`: upstream prerequisite task UIDs (`tsk_...`, max 16/task, omitted when empty; cross-project allowed). On write, both `tsk_...` UIDs and readable identifiers (e.g. `PROJ-10`) are accepted and normalized to immutable UIDs; unknown IDs, self-dependencies, and cycles are rejected. Only `completed` satisfies a dependency (`cancelled` keeps downstream tasks blocked).',
  '- `specRev` increments automatically only when `title` or Markdown spec body changes; `publishedSpecRev` is human-published and cannot be edited directly by agents (omitted when both are 1).',
  '- `evidences[]`: structured verification proofs (max 16/task, omitted when empty); `kind` matches `^[a-z0-9][a-z0-9_-]{0,31}$`; optional `attachments[]` (max 6/evidence): `{ kind (image|artifact|file|url), ref, title?, cwd? }`. For `artifact`, use a bare artifact ID as `ref`.',
  '- Completion gates: moving a task to a `completed` stage fails with `stale_spec` when the bound session has not synced the latest `publishedSpecRev` under `staleGate: block`, and fails with `missing_evidences` when project `requiredEvidences` are not all satisfied in `evidences[]`.',
  '- `links[].kind`: `artifact | file | github` (task-level docs, specs, artifacts, and PRs/issues only; do not link source code files or agent instruction/skill files such as `AGENTS.md` / `CLAUDE.md` / `SKILL.md`, and reference code paths in the spec body instead; `subtype`: `pr | issue` for `github`; `artifact` refs must be bare IDs matching `^[\\w-]{1,160}$`; relative `file` links include `cwd`; `github` links hold `https://` PR/Issue URLs and map to `~/.dsh/ro/github/<host>/<owner>/<repo>/{prs,issues}/<n>/detail.md`, with PR siblings `diff.patch`, `reviews.md`, `checks.json`).',
  '- `routineId`: optional routine ID on tasks spawned from a routine (omitted when null).',
  '- `routines/<id>.md` frontmatter: `rev`, `id`, `title`, `project?`, `priority`, `labels?`, `cadenceDays?` (`1-365`), `useWorktree?`, `modelSelection?` (`{ provider, model, reasoningEffort? }`), `pinned?`, `position`, `runCount?`, `lastRunAt?`, `lastTaskId?`, `createdAt`, `updatedAt`.',
  '- Keep `rev` intact on edits; host increments it on accept.',
  '- Close/cancel tasks by moving `stage` to a `completed` or `cancelled` category stage; do not `rm` task files.',
  '- Subtasks are separate task files whose frontmatter sets `parent: <parent_uid>`; mark each completed subtask by setting its `stage` to a `completed` category stage (or via `board_write`).',
  '- Validation errors: sync tools fail with `DSH_FS_ERROR <json>` (containing `allowed`); external CLIs inspect `tasks/<KEY>-<N>.error.json` or `*.conflict.md`.',
  '',
].join('\n')

class YamlParseError extends Error {
  constructor(message, line = 1) {
    super(message)
    this.name = 'YamlParseError'
    this.line = line
  }
}

const isRecord = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const asciiLower = v => String(v ?? '').trim().replace(/[A-Z]+/g, m => m.toLowerCase())

function makeId(prefix, existing = null) {
  for (let i = 0; i < 32; i += 1) {
    const candidate = `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
    if (!existing || !existing.has(candidate)) return candidate
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

function stripYamlComment(raw) {
  if (raw.indexOf('#') === -1) return raw.trimEnd()
  let quote = ''
  let escaped = false
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i]
    if (quote === '"') {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') quote = ''
      continue
    }
    if (quote === "'") {
      if (ch === "'") {
        if (raw[i + 1] === "'") i += 1
        else quote = ''
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      continue
    }
    if (ch === '#' && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(0, i).trimEnd()
    }
  }
  return raw.trimEnd()
}

function parseDoubleQuoted(raw, lineNo) {
  let out = ''
  let i = 1
  while (i < raw.length) {
    const ch = raw[i]
    if (ch === '"') {
      if (raw.slice(i + 1).trim()) {
        throw new YamlParseError('Unexpected characters after closing double quote', lineNo)
      }
      return out
    }
    if (ch === '\\') {
      i += 1
      if (i >= raw.length) throw new YamlParseError('Unterminated escape sequence', lineNo)
      const esc = raw[i]
      if (esc === 'n') out += '\n'
      else if (esc === 'r') out += '\r'
      else if (esc === 't') out += '\t'
      else if (esc === '"' || esc === '\\' || esc === '/') out += esc
      else if (esc === 'b') out += '\b'
      else if (esc === 'f') out += '\f'
      else if (esc === 'u') {
        const hex = raw.slice(i + 1, i + 5)
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new YamlParseError('Invalid unicode escape', lineNo)
        out += String.fromCharCode(Number.parseInt(hex, 16))
        i += 4
      } else {
        out += esc
      }
      i += 1
      continue
    }
    out += ch
    i += 1
  }
  throw new YamlParseError('Unterminated double-quoted string', lineNo)
}

function parseSingleQuoted(raw, lineNo) {
  let out = ''
  let i = 1
  while (i < raw.length) {
    const ch = raw[i]
    if (ch === "'") {
      if (raw[i + 1] === "'") {
        out += "'"
        i += 2
        continue
      }
      if (raw.slice(i + 1).trim()) {
        throw new YamlParseError('Unexpected characters after closing single quote', lineNo)
      }
      return out
    }
    out += ch
    i += 1
  }
  throw new YamlParseError('Unterminated single-quoted string', lineNo)
}

function parseFlow(raw, lineNo) {
  let pos = 0
  const skipWs = () => {
    while (pos < raw.length && /\s/.test(raw[pos])) pos += 1
  }
  const readDouble = () => {
    pos += 1
    let out = ''
    while (pos < raw.length) {
      const ch = raw[pos]
      if (ch === '"') {
        pos += 1
        return out
      }
      if (ch === '\\') {
        pos += 1
        if (pos >= raw.length) throw new YamlParseError('Unterminated escape in flow string', lineNo)
        const esc = raw[pos]
        if (esc === 'n') out += '\n'
        else if (esc === 'r') out += '\r'
        else if (esc === 't') out += '\t'
        else if (esc === '"' || esc === '\\' || esc === '/') out += esc
        else if (esc === 'b') out += '\b'
        else if (esc === 'f') out += '\f'
        else if (esc === 'u') {
          const hex = raw.slice(pos + 1, pos + 5)
          if (!/^[0-9a-fA-F]{4}$/.test(hex)) throw new YamlParseError('Invalid unicode escape', lineNo)
          out += String.fromCharCode(Number.parseInt(hex, 16))
          pos += 4
        } else {
          out += esc
        }
        pos += 1
        continue
      }
      out += ch
      pos += 1
    }
    throw new YamlParseError('Unterminated double-quoted string in flow collection', lineNo)
  }
  const readSingle = () => {
    pos += 1
    let out = ''
    while (pos < raw.length) {
      const ch = raw[pos]
      if (ch === "'") {
        if (raw[pos + 1] === "'") {
          out += "'"
          pos += 2
          continue
        }
        pos += 1
        return out
      }
      out += ch
      pos += 1
    }
    throw new YamlParseError('Unterminated single-quoted string in flow collection', lineNo)
  }
  const readValue = stopChars => {
    skipWs()
    if (pos >= raw.length) throw new YamlParseError('Unexpected end of flow collection', lineNo)
    const ch = raw[pos]
    if (ch === '[') return readArray()
    if (ch === '{') return readObject()
    if (ch === '"') return readDouble()
    if (ch === "'") return readSingle()
    const start = pos
    while (pos < raw.length && !stopChars.includes(raw[pos])) pos += 1
    return parseScalar(raw.slice(start, pos).trim(), lineNo)
  }
  const readArray = () => {
    pos += 1
    const arr = []
    skipWs()
    if (raw[pos] === ']') {
      pos += 1
      return arr
    }
    while (pos < raw.length) {
      arr.push(readValue(',]'))
      skipWs()
      if (raw[pos] === ',') {
        pos += 1
        skipWs()
        if (raw[pos] === ']') {
          pos += 1
          return arr
        }
        continue
      }
      if (raw[pos] === ']') {
        pos += 1
        return arr
      }
      throw new YamlParseError('Expected "," or "]" in flow sequence', lineNo)
    }
    throw new YamlParseError('Unclosed "[" in flow sequence', lineNo)
  }
  const readObject = () => {
    pos += 1
    const obj = {}
    skipWs()
    if (raw[pos] === '}') {
      pos += 1
      return obj
    }
    while (pos < raw.length) {
      skipWs()
      let key
      if (raw[pos] === '"') key = readDouble()
      else if (raw[pos] === "'") key = readSingle()
      else {
        const start = pos
        while (pos < raw.length && raw[pos] !== ':' && raw[pos] !== ',' && raw[pos] !== '}') pos += 1
        key = raw.slice(start, pos).trim()
      }
      skipWs()
      if (raw[pos] !== ':') throw new YamlParseError('Expected ":" in flow mapping', lineNo)
      pos += 1
      obj[key] = readValue(',}')
      skipWs()
      if (raw[pos] === ',') {
        pos += 1
        skipWs()
        if (raw[pos] === '}') {
          pos += 1
          return obj
        }
        continue
      }
      if (raw[pos] === '}') {
        pos += 1
        return obj
      }
      throw new YamlParseError('Expected "," or "}" in flow mapping', lineNo)
    }
    throw new YamlParseError('Unclosed "{" in flow mapping', lineNo)
  }
  const value = readValue('')
  skipWs()
  if (pos < raw.length) throw new YamlParseError('Unexpected trailing characters after flow collection', lineNo)
  return value
}

function parseScalar(raw, lineNo) {
  const s = raw.trim()
  if (!s) return null
  const c0 = s.charCodeAt(0)
  if (c0 === 34) return parseDoubleQuoted(s, lineNo)
  if (c0 === 39) return parseSingleQuoted(s, lineNo)
  if (c0 === 91 || c0 === 123) return parseFlow(s, lineNo)
  if (s.length <= 5) {
    if (s === 'null' || s === 'Null' || s === 'NULL' || s === '~') return null
    if (s === 'true' || s === 'True' || s === 'TRUE') return true
    if (s === 'false' || s === 'False' || s === 'FALSE') return false
  }
  if ((c0 >= 48 && c0 <= 57) || c0 === 45) {
    if (NUMBER_RE.test(s)) {
      const n = Number(s)
      if (Number.isFinite(n)) return n
    }
  }
  return s
}

function parseKeyToken(rawKey, lineNo) {
  const trimmed = rawKey.trim()
  if (trimmed.startsWith('"')) return parseDoubleQuoted(trimmed, lineNo)
  if (trimmed.startsWith("'")) return parseSingleQuoted(trimmed, lineNo)
  return trimmed
}

function flowBalanceDelta(text) {
  let depth = 0
  let quote = ''
  let escaped = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quote === '"') {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === '"') quote = ''
      continue
    }
    if (quote === "'") {
      if (ch === "'") {
        if (text[i + 1] === "'") i += 1
        else quote = ''
      }
      continue
    }
    if (ch === '"' || ch === "'") quote = ch
    else if (ch === '[' || ch === '{') depth += 1
    else if (ch === ']' || ch === '}') depth -= 1
  }
  return depth
}

function parseBlockScalar(rawLines, startIdx, header, parentIndent) {
  const m = /^([|>])([+-]?)(\d*)$/.exec(header.trim())
  if (!m) return null
  const style = m[1]
  const chomp = m[2]
  const explicitIndent = m[3] ? Number.parseInt(m[3], 10) : 0
  let idx = startIdx
  const collected = []
  let contentIndent = explicitIndent > 0 ? parentIndent + explicitIndent : -1
  while (idx < rawLines.length) {
    const line = rawLines[idx]
    if (/^\s*$/.test(line)) {
      collected.push({ blank: true, text: '' })
      idx += 1
      continue
    }
    const lead = line.match(/^ */)[0].length
    if (contentIndent < 0) {
      if (lead <= parentIndent) break
      contentIndent = lead
    }
    if (lead < contentIndent) break
    collected.push({ blank: false, text: line.slice(contentIndent) })
    idx += 1
  }
  let trailingBlanks = 0
  while (collected.length > 0 && collected[collected.length - 1].blank) {
    collected.pop()
    trailingBlanks += 1
  }
  let value = ''
  if (style === '|') {
    value = collected.map(item => (item.blank ? '' : item.text)).join('\n')
  } else {
    const out = []
    for (let i = 0; i < collected.length; i += 1) {
      const cur = collected[i]
      if (cur.blank) {
        out.push('\n')
        continue
      }
      const prev = i > 0 ? collected[i - 1] : null
      if (prev && !prev.blank) {
        const moreIndented = cur.text.startsWith(' ') || prev.text.startsWith(' ')
        out.push(moreIndented ? '\n' : ' ')
      }
      out.push(cur.text)
    }
    value = out.join('')
  }
  if (chomp === '+') {
    value += '\n'.repeat(trailingBlanks + (collected.length > 0 ? 1 : 0))
  } else if (chomp === '') {
    if (collected.length > 0) value += '\n'
  }
  return { value, nextIdx: idx }
}

function matchYamlKey(text) {
  const len = text.length
  if (len === 0) return null
  const c0 = text.charCodeAt(0)
  if (c0 === 34 || c0 === 39) {
    const m = YAML_KEY_RE.exec(text)
    return m ? { rawKey: m[1], rest: m[2] ?? '', quoted: true } : null
  }
  let i = 0
  while (i < len) {
    const c = text.charCodeAt(i)
    if ((c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 || c === 46 || c === 45) {
      i += 1
    } else {
      break
    }
  }
  if (i === 0) return null
  const keyEnd = i
  while (i < len && (text.charCodeAt(i) === 32 || text.charCodeAt(i) === 9)) i += 1
  if (i >= len) return null
  const cc = text.charCodeAt(i)
  if (cc !== 58) {
    if (cc < 32 || cc > 127) {
      const m = YAML_KEY_RE.exec(text)
      return m ? { rawKey: m[1], rest: m[2] ?? '', quoted: false } : null
    }
    return null
  }
  const nextIdx = i + 1
  if (nextIdx === len) {
    return { rawKey: text.slice(0, keyEnd), rest: '', quoted: false }
  }
  const nc = text.charCodeAt(nextIdx)
  if (nc === 32 || nc === 9) {
    let restStart = nextIdx + 1
    while (restStart < len && (text.charCodeAt(restStart) === 32 || text.charCodeAt(restStart) === 9)) restStart += 1
    if (restStart < len) {
      const rc = text.charCodeAt(restStart)
      if (rc < 32 || rc > 127) {
        const m = YAML_KEY_RE.exec(text)
        return m ? { rawKey: m[1], rest: m[2] ?? '', quoted: false } : null
      }
      return { rawKey: text.slice(0, keyEnd), rest: text.slice(restStart), quoted: false }
    }
    return { rawKey: text.slice(0, keyEnd), rest: '', quoted: false }
  }
  if (nc < 32 || nc > 127) {
    const m = YAML_KEY_RE.exec(text)
    return m ? { rawKey: m[1], rest: m[2] ?? '', quoted: false } : null
  }
  return null
}

const BLOCK_SCALAR_HEADER_RE = /^[|>][+-]?\d*$/

export function parseYaml(source, fieldLines = null) {
  const rawStr = String(source ?? '')
  const normalized = rawStr.indexOf('\r') === -1 ? rawStr : rawStr.replace(/\r\n?/g, '\n')
  const rawLines = normalized.split('\n')
  const lineCount = rawLines.length
  const infoCache = []
  infoCache.length = lineCount

  const isBlankOrComment = idx => {
    const raw = rawLines[idx]
    const len = raw.length
    let i = 0
    while (i < len) {
      const c = raw.charCodeAt(i)
      if (c === 32 || c === 9) {
        i += 1
      } else if (c === 35) {
        return true
      } else if (c > 32 && c < 128) {
        return false
      } else {
        const trimmed = raw.trimStart()
        return trimmed.length === 0 || trimmed.charCodeAt(0) === 35
      }
    }
    return true
  }

  const lineInfo = idx => {
    const cached = infoCache[idx]
    if (cached !== undefined) return cached
    const raw = rawLines[idx]
    const len = raw.length
    let indent = 0
    while (indent < len) {
      const c = raw.charCodeAt(indent)
      if (c === 32) indent += 1
      else if (c === 9) throw new YamlParseError('Tabs are not allowed in YAML indentation', idx + 1)
      else break
    }
    const body = indent === 0 ? raw : raw.slice(indent)
    const info = { lineNo: idx + 1, indent, text: stripYamlComment(body) }
    infoCache[idx] = info
    return info
  }

  const skipEmpty = idx => {
    while (idx < lineCount && isBlankOrComment(idx)) idx += 1
    return idx
  }

  const collectFlowText = (firstText, startIdx, lineNo) => {
    let combined = firstText
    let depth = flowBalanceDelta(combined)
    let idx = startIdx
    while (depth > 0 && idx < rawLines.length) {
      const next = stripYamlComment(rawLines[idx]).trim()
      if (next) {
        combined += ` ${next}`
        depth += flowBalanceDelta(next)
      }
      idx += 1
    }
    if (depth !== 0) throw new YamlParseError('Unclosed flow collection', lineNo)
    return { value: parseFlow(combined, lineNo), nextIdx: idx }
  }

  const parseValueExpr = (expr, nextIdx, parentIndent, lineNo) => {
    const trimmed = expr.trim()
    if (!trimmed) {
      const childIdx = skipEmpty(nextIdx)
      if (childIdx >= rawLines.length) return { value: null, nextIdx: childIdx }
      const child = lineInfo(childIdx)
      if (child.indent > parentIndent || (child.indent === parentIndent && (child.text === '-' || child.text.startsWith('- ')))) {
        return parseNode(childIdx)
      }
      return { value: null, nextIdx: childIdx }
    }
    const c0 = trimmed.charCodeAt(0)
    if ((c0 === 124 || c0 === 62) && BLOCK_SCALAR_HEADER_RE.test(trimmed)) {
      return parseBlockScalar(rawLines, nextIdx, trimmed, parentIndent)
    }
    if ((c0 === 91 || c0 === 123) && flowBalanceDelta(trimmed) > 0) {
      return collectFlowText(trimmed, nextIdx, lineNo)
    }
    return { value: parseScalar(trimmed, lineNo), nextIdx }
  }

  const parseMappingEntries = (startIdx, mapIndent, initialObj = {}, recordTop = false) => {
    const obj = initialObj
    let idx = skipEmpty(startIdx)
    while (idx < lineCount) {
      const info = lineInfo(idx)
      if (info.indent < mapIndent) break
      if (info.indent > mapIndent) {
        throw new YamlParseError('Unexpected indentation in YAML mapping', info.lineNo)
      }
      if (info.text === '-' || info.text.startsWith('- ')) break
      const m = matchYamlKey(info.text)
      if (!m) throw new YamlParseError(`Invalid YAML mapping entry: ${info.text}`, info.lineNo)
      const key = m.quoted ? parseKeyToken(m.rawKey, info.lineNo) : m.rawKey
      if (recordTop && fieldLines && !Object.hasOwn(fieldLines, key)) {
        fieldLines[key] = info.lineNo
      }
      const parsed = parseValueExpr(m.rest, idx + 1, mapIndent, info.lineNo)
      obj[key] = parsed.value
      idx = skipEmpty(parsed.nextIdx)
    }
    return { value: obj, nextIdx: idx }
  }

  const parseSequence = (startIdx, seqIndent) => {
    const arr = []
    let idx = skipEmpty(startIdx)
    while (idx < lineCount) {
      const info = lineInfo(idx)
      if (info.indent < seqIndent) break
      if (info.indent > seqIndent) {
        throw new YamlParseError('Unexpected indentation in YAML sequence', info.lineNo)
      }
      if (info.text !== '-' && !info.text.startsWith('- ')) break
      const afterDash = info.text === '-' ? '' : info.text.slice(1)
      let leadingSpaces = 0
      while (leadingSpaces < afterDash.length && afterDash.charCodeAt(leadingSpaces) === 32) leadingSpaces += 1
      const content = afterDash.slice(leadingSpaces)
      const itemIndent = seqIndent + 1 + Math.max(1, leadingSpaces)
      if (!content) {
        const childIdx = skipEmpty(idx + 1)
        if (childIdx >= lineCount) {
          arr.push(null)
          idx = childIdx
          continue
        }
        const child = lineInfo(childIdx)
        if (child.indent <= seqIndent) {
          arr.push(null)
          idx = childIdx
          continue
        }
        const parsed = parseNode(childIdx)
        arr.push(parsed.value)
        idx = skipEmpty(parsed.nextIdx)
        continue
      }
      const keyMatch = matchYamlKey(content)
      if (keyMatch) {
        const key = keyMatch.quoted ? parseKeyToken(keyMatch.rawKey, info.lineNo) : keyMatch.rawKey
        const firstVal = parseValueExpr(keyMatch.rest, idx + 1, itemIndent, info.lineNo)
        const obj = { [key]: firstVal.value }
        const fullObj = parseMappingEntries(firstVal.nextIdx, itemIndent, obj, false)
        arr.push(fullObj.value)
        idx = skipEmpty(fullObj.nextIdx)
        continue
      }
      const parsed = parseValueExpr(content, idx + 1, itemIndent, info.lineNo)
      arr.push(parsed.value)
      idx = skipEmpty(parsed.nextIdx)
    }
    return { value: arr, nextIdx: idx }
  }

  const parseNode = (startIdx, isRoot = false) => {
    const idx = skipEmpty(startIdx)
    if (idx >= lineCount) return { value: null, nextIdx: idx }
    const info = lineInfo(idx)
    if (info.text === '-' || info.text.startsWith('- ')) {
      return parseSequence(idx, info.indent)
    }
    if (matchYamlKey(info.text)) {
      return parseMappingEntries(idx, info.indent, {}, isRoot)
    }
    if ((info.text.startsWith('[') || info.text.startsWith('{')) && flowBalanceDelta(info.text) > 0) {
      return collectFlowText(info.text, idx + 1, info.lineNo)
    }
    return { value: parseScalar(info.text, info.lineNo), nextIdx: idx + 1 }
  }

  const firstIdx = skipEmpty(0)
  if (firstIdx >= rawLines.length) return {}
  const result = parseNode(firstIdx, true)
  const trailingIdx = skipEmpty(result.nextIdx)
  if (trailingIdx < rawLines.length) {
    const extra = lineInfo(trailingIdx)
    throw new YamlParseError(`Unexpected YAML content: ${extra.text}`, extra.lineNo)
  }
  return result.value
}

const CONTROL_CHAR_RE = new RegExp(`[${String.fromCharCode(0)}-${String.fromCharCode(31)}${String.fromCharCode(127)}]`)
const CONTROL_CHAR_BLOCK_RE = new RegExp(`[${String.fromCharCode(0)}-${String.fromCharCode(8)}${String.fromCharCode(11)}-${String.fromCharCode(31)}${String.fromCharCode(127)}]`)
const YAML_EDGE_WS_RE = /^\s|\s$/
const YAML_BOOL_NULL_RE = /^(?:null|Null|NULL|~|true|True|TRUE|false|False|FALSE|yes|Yes|YES|no|No|NO|on|On|ON|off|Off|OFF)$/
const YAML_LEADING_SPECIAL_RE = /^[-?:,[\]{}#&*!|>'"%@`]/
const YAML_COLON_OR_HASH_RE = /[:]\s|:$|\s#/
const YAML_FLOW_SPECIAL_RE = /[,[\]{}:#"'\\\s]/
const YAML_SIMPLE_KEY_RE = /^[a-zA-Z0-9_.-]+$/

function hasControlChar(str, allowBlockWhitespace = false) {
  return allowBlockWhitespace ? CONTROL_CHAR_BLOCK_RE.test(str) : CONTROL_CHAR_RE.test(str)
}

function needsYamlQuotes(str) {
  const len = str.length
  if (len === 0) return true
  const c0 = str.charCodeAt(0)
  const cLast = str.charCodeAt(len - 1)
  if (c0 <= 32 || cLast <= 32 || (c0 >= 127 && YAML_EDGE_WS_RE.test(str)) || (cLast >= 127 && YAML_EDGE_WS_RE.test(str))) {
    if (YAML_EDGE_WS_RE.test(str)) return true
  }
  if (len <= 5 && YAML_BOOL_NULL_RE.test(str)) return true
  if (((c0 >= 48 && c0 <= 57) || c0 === 45) && NUMBER_RE.test(str)) return true
  if (YAML_LEADING_SPECIAL_RE.test(str)) return true
  if ((str.indexOf(':') !== -1 || str.indexOf('#') !== -1) && YAML_COLON_OR_HASH_RE.test(str)) return true
  if (CONTROL_CHAR_RE.test(str)) return true
  return false
}

function formatYamlScalar(value, indent = 0) {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'null'
  const str = String(value)
  if (str.includes('\n') && !hasControlChar(str, true)) {
    const pad = ' '.repeat(indent + 2)
    const chomp = str.endsWith('\n') ? '' : '-'
    const body = str.replace(/\n$/, '').split('\n').map(l => (l === '' ? '' : `${pad}${l}`)).join('\n')
    return `|${chomp}\n${body}`
  }
  return needsYamlQuotes(str) ? JSON.stringify(str) : str
}

function formatFlowItem(value) {
  const str = String(value ?? '')
  if (!str || YAML_FLOW_SPECIAL_RE.test(str) || needsYamlQuotes(str)) return JSON.stringify(str)
  return str
}

function formatYamlKey(key) {
  return YAML_SIMPLE_KEY_RE.test(key) ? key : JSON.stringify(key)
}

function formatYamlValue(value, indent = 0) {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const pad = ' '.repeat(indent)
    return value.map(item => {
      if (isRecord(item)) {
        const entries = Object.entries(item).filter(([, v]) => v !== undefined)
        if (entries.length === 0) return `${pad}- {}`
        return entries.map(([k, v], idx) => {
          const prefix = idx === 0 ? `${pad}- ` : `${pad}  `
          const keyPart = formatYamlKey(k)
          if (Array.isArray(v)) {
            if (v.length === 0) return `${prefix}${keyPart}: []`
            return `${prefix}${keyPart}:\n${formatYamlValue(v, indent + 4)}`
          }
          if (isRecord(v)) {
            const subEntries = Object.entries(v).filter(([, sv]) => sv !== undefined)
            if (subEntries.length === 0) return `${prefix}${keyPart}: {}`
            return `${prefix}${keyPart}:\n${formatYamlValue(v, indent + 4)}`
          }
          return `${prefix}${keyPart}: ${formatYamlScalar(v, indent + 2)}`
        }).join('\n')
      }
      if (Array.isArray(item)) {
        if (item.length === 0) return `${pad}- []`
        return `${pad}-\n${formatYamlValue(item, indent + 2)}`
      }
      return `${pad}- ${formatYamlScalar(item, indent)}`
    }).join('\n')
  }
  if (isRecord(value)) {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined)
    if (entries.length === 0) return '{}'
    const pad = ' '.repeat(indent)
    return entries.map(([k, v]) => {
      const keyPart = formatYamlKey(k)
      if (Array.isArray(v)) {
        if (v.length === 0) return `${pad}${keyPart}: []`
        return `${pad}${keyPart}:\n${formatYamlValue(v, indent + 2)}`
      }
      if (isRecord(v)) {
        const subEntries = Object.entries(v).filter(([, sv]) => sv !== undefined)
        if (subEntries.length === 0) return `${pad}${keyPart}: {}`
        return `${pad}${keyPart}:\n${formatYamlValue(v, indent + 2)}`
      }
      return `${pad}${keyPart}: ${formatYamlScalar(v, indent)}`
    }).join('\n')
  }
  return formatYamlScalar(value, indent)
}

export function stringifyYaml(value) {
  return `${formatYamlValue(value, 0)}\n`
}

function isDashDelimiterLine(str, start, end) {
  if (end - start < 3) return false
  if (str.charCodeAt(start) !== 45 || str.charCodeAt(start + 1) !== 45 || str.charCodeAt(start + 2) !== 45) return false
  for (let i = start + 3; i < end; i += 1) {
    const c = str.charCodeAt(i)
    if (c !== 32 && c !== 9) return false
  }
  return true
}

export function parseFrontmatterDoc(rawText) {
  const raw = String(rawText ?? '')
  const noBom = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw
  const clean = noBom.indexOf('\r') === -1 ? noBom : noBom.replace(/\r\n?/g, '\n')
  const totalLen = clean.length
  const firstNl = clean.indexOf('\n')
  const firstEnd = firstNl < 0 ? totalLen : firstNl
  if (!isDashDelimiterLine(clean, 0, firstEnd)) {
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line: 1,
        hint: 'Markdown file must begin with YAML frontmatter delimited by --- lines.',
      },
    }
  }
  let closeLineStart = -1
  let closeNl = -1
  if (firstNl >= 0) {
    let pos = firstNl + 1
    while (pos <= totalLen) {
      const nl = clean.indexOf('\n', pos)
      const end = nl < 0 ? totalLen : nl
      if (isDashDelimiterLine(clean, pos, end)) {
        closeLineStart = pos
        closeNl = nl
        break
      }
      if (nl < 0) break
      pos = nl + 1
    }
  }
  if (closeLineStart < 0) {
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line: 1,
        hint: 'Missing closing --- delimiter for YAML frontmatter.',
      },
    }
  }
  const yamlText = closeLineStart === firstNl + 1 ? '' : clean.slice(firstNl + 1, closeLineStart - 1)
  const rawFieldLines = {}
  let data
  try {
    data = parseYaml(yamlText, rawFieldLines)
  } catch (error) {
    const line = error instanceof YamlParseError ? error.line + 1 : 2
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line,
        hint: error?.message || 'Malformed YAML frontmatter.',
      },
    }
  }
  if (!isRecord(data)) {
    return {
      ok: false,
      error: {
        code: 'invalid_yaml',
        line: 2,
        hint: 'YAML frontmatter must be a mapping object.',
      },
    }
  }
  const fieldLines = {}
  for (const [k, v] of Object.entries(rawFieldLines)) {
    fieldLines[k] = v + 1
  }
  let body = ''
  if (closeNl >= 0) {
    let bodyStart = closeNl + 1
    if (bodyStart < totalLen && clean.charCodeAt(bodyStart) === 10) bodyStart += 1
    let bodyEnd = totalLen
    while (bodyEnd > bodyStart && clean.charCodeAt(bodyEnd - 1) === 10) bodyEnd -= 1
    if (bodyEnd > bodyStart) body = clean.slice(bodyStart, bodyEnd)
  }
  return { ok: true, data, body, fieldLines }
}

export function serializeProjectsYaml(projects) {
  const items = (Array.isArray(projects) ? projects : []).map(p => ({
    id: p.id,
    key: p.key,
    name: p.name,
    color: p.color,
    cwd: p.cwd ?? null,
    nextNumber: p.nextNumber,
    ...(p.staleGate && p.staleGate !== 'block' ? { staleGate: p.staleGate } : {}),
    ...(Array.isArray(p.requiredEvidences) && p.requiredEvidences.length > 0 ? { requiredEvidences: p.requiredEvidences } : {}),
    version: p.version,
  }))
  return stringifyYaml({ projects: items })
}

export function serializeStagesYaml(stages) {
  const items = sortStages(Array.isArray(stages) ? stages : []).map(s => ({
    id: s.id,
    projectId: s.projectId ?? null,
    name: s.name,
    category: s.category,
    color: s.color,
    position: s.position,
    collapsedByDefault: s.collapsedByDefault === true,
    version: s.version,
  }))
  return stringifyYaml({ stages: items })
}

export function serializeLabelsYaml(labels) {
  const items = (Array.isArray(labels) ? labels : []).map(l => ({
    id: l.id,
    projectId: l.projectId ?? null,
    name: l.name,
    color: l.color,
    version: l.version,
  }))
  return stringifyYaml({ labels: items })
}

export function serializeSettingsYaml(settings) {
  const turnEndMove = resolveTurnEndMove(settings)
  const kickoffPromptTemplate = normalizeKickoffTemplate(settings?.kickoffPromptTemplate)
  const generateModel = normalizeGenerateModel(settings?.generateModel)
  return stringifyYaml({
    turnEndMove,
    autoMoveToReviewOnTurnEnd: turnEndMove === 'review',
    ...(kickoffPromptTemplate ? { kickoffPromptTemplate } : {}),
    ...(generateModel ? { generateModel } : {}),
    generateSubtasks: settings?.generateSubtasks === true,
    ...(settings?.snapshotPatchOnReview === true ? { snapshotPatchOnReview: true } : {}),
  })
}

export function serializeAssetsJson(assets) {
  return `${JSON.stringify({ version: 1, assets: isRecord(assets) ? assets : {} }, null, 2)}\n`
}

export function serializeTaskMd(state, task) {
  const ident = taskIdentifier(state, task)
  const lines = [
    '---',
    `rev: ${Number.isInteger(task.version) && task.version >= 1 ? task.version : 1}`,
    `uid: ${formatYamlScalar(task.id)}`,
    `id: ${ident}`,
    `project: ${formatYamlScalar(task.projectId)}`,
    `title: ${formatYamlScalar(task.title)}`,
    `stage: ${formatYamlScalar(task.statusId)}`,
    `priority: ${task.priority}`,
    `position: ${Number.isFinite(task.position) ? task.position : 0}`,
    `labels: [${(task.labelIds ?? []).map(formatFlowItem).join(', ')}]`,
  ]
  if (task.parentTaskId) {
    lines.push(`parent: ${formatYamlScalar(task.parentTaskId)}`)
  }
  if (Array.isArray(task.dependsOn) && task.dependsOn.length > 0) {
    lines.push(`dependsOn: [${task.dependsOn.map(formatFlowItem).join(', ')}]`)
  }
  if (task.routineId) {
    lines.push(`routineId: ${formatYamlScalar(task.routineId)}`)
  }
  if (task.dueAt) {
    lines.push(`dueAt: ${task.dueAt}`)
  }
  if (task.primarySessionId) {
    lines.push(`primarySessionId: ${formatYamlScalar(task.primarySessionId)}`)
  }
  if (Array.isArray(task.sessionIds) && task.sessionIds.length > 0) {
    lines.push(`sessionIds: [${task.sessionIds.map(formatFlowItem).join(', ')}]`)
    const titles = sessionTitleSnapshots(task.sessionIds, task.sessionTitles)
    if (titles) lines.push(`sessionTitles:\n${formatYamlValue(titles, 2)}`)
  }
  const specRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
  const publishedSpecRev = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1
    ? Math.min(specRev, task.publishedSpecRev)
    : 1
  if (specRev > 1 || publishedSpecRev > 1) {
    lines.push(`specRev: ${specRev}`)
    lines.push(`publishedSpecRev: ${publishedSpecRev}`)
    if (specRev > publishedSpecRev && typeof task.publishedTitle === 'string' && typeof task.publishedDescription === 'string') {
      lines.push(`publishedTitle: ${JSON.stringify(task.publishedTitle)}`)
      lines.push(`publishedDescription: ${JSON.stringify(task.publishedDescription)}`)
    }
  }
  if (Array.isArray(task.links) && task.links.length > 0) {
    const serializedLinks = task.links.map(link => ({
      id: link.id,
      kind: link.kind,
      ref: link.ref,
      ...(link.subtype && link.kind === 'github' ? { subtype: link.subtype } : {}),
      ...(link.title ? { title: link.title } : {}),
      ...(link.cwd ? { cwd: link.cwd } : {}),
      addedAt: link.addedAt,
    }))
    lines.push(`links:\n${formatYamlValue(serializedLinks, 2)}`)
  }
  if (Array.isArray(task.evidences) && task.evidences.length > 0) {
    const serializedEvidences = task.evidences.map(ev => {
      const attachments = Array.isArray(ev.attachments) && ev.attachments.length > 0
        ? ev.attachments.map(att => ({
            kind: att.kind,
            ref: att.ref,
            ...(att.title ? { title: att.title } : {}),
            ...(att.cwd ? { cwd: att.cwd } : {}),
          }))
        : null
      return {
        id: ev.id,
        kind: ev.kind,
        summary: ev.summary,
        ...(ev.uri ? { uri: ev.uri } : {}),
        ...(attachments ? { attachments } : {}),
        author: ev.author === 'agent' ? 'agent' : 'user',
        verifiedAt: Number.isFinite(ev.verifiedAt) ? Math.trunc(ev.verifiedAt) : Date.now(),
      }
    })
    lines.push(`evidences:\n${formatYamlValue(serializedEvidences, 2)}`)
  }
  lines.push(`createdAt: ${Number.isFinite(task.createdAt) ? Math.trunc(task.createdAt) : Date.now()}`)
  lines.push(`updatedAt: ${Number.isFinite(task.updatedAt) ? Math.trunc(task.updatedAt) : Date.now()}`)
  if (Number.isFinite(task.completedAt)) {
    lines.push(`completedAt: ${Math.trunc(task.completedAt)}`)
  }
  lines.push('---')
  const body = String(task.description ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '')
  return body ? `${lines.join('\n')}\n\n${body}\n` : `${lines.join('\n')}\n`
}

export function serializeRoutineMd(_state, routine) {
  const lines = [
    '---',
    `rev: ${Number.isInteger(routine.version) && routine.version >= 1 ? routine.version : 1}`,
    `id: ${formatYamlScalar(routine.id)}`,
    `title: ${formatYamlScalar(routine.title)}`,
  ]
  if (routine.projectId) {
    lines.push(`project: ${formatYamlScalar(routine.projectId)}`)
  }
  lines.push(`priority: ${PRIORITIES.includes(routine.priority) ? routine.priority : 'none'}`)
  if (Array.isArray(routine.labelIds) && routine.labelIds.length > 0) {
    lines.push(`labels: [${routine.labelIds.map(formatFlowItem).join(', ')}]`)
  }
  const cadenceDays = normalizeCadenceDays(routine.cadenceDays)
  if (cadenceDays !== null) {
    lines.push(`cadenceDays: ${cadenceDays}`)
  }
  if (routine.useWorktree === true) {
    lines.push('useWorktree: true')
  }
  const modelSelection = normalizeRoutineModel(routine.modelSelection)
  if (modelSelection) {
    lines.push(`modelSelection:\n${formatYamlValue(modelSelection, 2)}`)
  }
  if (routine.pinned === true) {
    lines.push('pinned: true')
  }
  lines.push(`position: ${Number.isFinite(routine.position) ? routine.position : 0}`)
  const runCount = Number.isInteger(routine.runCount) && routine.runCount >= 0 ? routine.runCount : 0
  if (runCount > 0) {
    lines.push(`runCount: ${runCount}`)
  }
  if (Number.isFinite(routine.lastRunAt)) {
    lines.push(`lastRunAt: ${Math.trunc(routine.lastRunAt)}`)
  }
  if (routine.lastTaskId) {
    lines.push(`lastTaskId: ${formatYamlScalar(routine.lastTaskId)}`)
  }
  lines.push(`createdAt: ${Number.isFinite(routine.createdAt) ? Math.trunc(routine.createdAt) : Date.now()}`)
  lines.push(`updatedAt: ${Number.isFinite(routine.updatedAt) ? Math.trunc(routine.updatedAt) : Date.now()}`)
  lines.push('---')
  const body = String(routine.description ?? '').replace(/\r\n?/g, '\n').replace(/\n+$/, '')
  return body ? `${lines.join('\n')}\n\n${body}\n` : `${lines.join('\n')}\n`
}

export function serializeNotesJsonl(notes) {
  const list = Array.isArray(notes) ? notes : []
  if (list.length === 0) return ''
  return `${list.map(n => JSON.stringify({
    id: n.id,
    ts: Number.isFinite(n.createdAt) ? Math.trunc(n.createdAt) : Date.now(),
    author: n.author === 'agent' ? 'agent' : 'user',
    ...(n.sessionId ? { sessionId: n.sessionId } : {}),
    body: n.body,
  })).join('\n')}\n`
}

export function serializeSessionJson(sessionId, link) {
  const safeId = safePathSegment(sessionId)
  const payload = {
    activeTaskId: link.activeTaskId ?? null,
    ...(link.activeTaskId
      ? {
          boundSpecRev: Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1 ? link.boundSpecRev : null,
          warnEmitted: link.warnEmitted === true,
        }
      : {}),
    updatedAt: Number.isFinite(link.updatedAt) ? Math.trunc(link.updatedAt) : Date.now(),
    ...(safeId !== sessionId ? { sessionId } : {}),
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

function taskCoreEqual(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  return a.id === b.id
    && a.projectId === b.projectId
    && a.number === b.number
    && a.title === b.title
    && a.description === b.description
    && a.statusId === b.statusId
    && a.priority === b.priority
    && a.position === b.position
    && a.parentTaskId === b.parentTaskId
    && (a.routineId ?? null) === (b.routineId ?? null)
    && a.dueAt === b.dueAt
    && a.primarySessionId === b.primarySessionId
    && a.specRev === b.specRev
    && a.publishedSpecRev === b.publishedSpecRev
    && (a.publishedTitle ?? null) === (b.publishedTitle ?? null)
    && (a.publishedDescription ?? null) === (b.publishedDescription ?? null)
    && a.version === b.version
    && a.createdAt === b.createdAt
    && a.updatedAt === b.updatedAt
    && a.completedAt === b.completedAt
    && JSON.stringify(a.labelIds) === JSON.stringify(b.labelIds)
    && JSON.stringify(a.dependsOn ?? []) === JSON.stringify(b.dependsOn ?? [])
    && JSON.stringify(a.sessionIds) === JSON.stringify(b.sessionIds)
    && JSON.stringify(a.sessionTitles ?? null) === JSON.stringify(b.sessionTitles ?? null)
    && JSON.stringify(a.links) === JSON.stringify(b.links)
    && JSON.stringify(a.evidences ?? []) === JSON.stringify(b.evidences ?? [])
}

function routineCoreEqual(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  return a.id === b.id
    && a.title === b.title
    && a.description === b.description
    && (a.projectId ?? null) === (b.projectId ?? null)
    && a.priority === b.priority
    && (a.cadenceDays ?? null) === (b.cadenceDays ?? null)
    && (a.useWorktree === true) === (b.useWorktree === true)
    && (a.pinned === true) === (b.pinned === true)
    && a.position === b.position
    && a.runCount === b.runCount
    && (a.lastRunAt ?? null) === (b.lastRunAt ?? null)
    && (a.lastTaskId ?? null) === (b.lastTaskId ?? null)
    && a.version === b.version
    && a.createdAt === b.createdAt
    && a.updatedAt === b.updatedAt
    && JSON.stringify(a.labelIds ?? []) === JSON.stringify(b.labelIds ?? [])
    && JSON.stringify(a.modelSelection ?? null) === JSON.stringify(b.modelSelection ?? null)
}

function taskCommitError(state, task, path, live) {
  if (task.parentTaskId) {
    const byId = new Map(state.tasks.map(t => [t.id, t]))
    if (byId.get(task.parentTaskId)?.projectId !== task.projectId || wouldCycleParent(byId, task.parentTaskId, task.id)) {
      return makeErr(path, 'invalid_field', {
        field: 'parent', got: task.parentTaskId,
        hint: 'Parent was removed, moved or would create a cycle. Re-read both tasks.',
      })
    }
  }
  const stage = resolveStage(state, task.projectId, task.statusId)
  if (!state.projects.some(p => p.id === task.projectId) || !stage) {
    return makeErr(path, 'invalid_field', { field: 'stage', hint: 'Project or stage changed. Re-read the board.' })
  }
  if (stage.category === 'completed' && state.stages.find(s => s.id === live?.statusId)?.category !== 'completed') {
    const missing = missingRequiredEvidences(state, task)
    if (missing.length) return makeErr(path, 'missing_evidences', { field: 'evidences', missing, hint: 'Project requirements changed. Add missing verification evidence.' })
  }
  return null
}

function receiptDetails(state, kind, item, previous = null) {
  const title = item.title.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LEN)
  const identifier = kind === 'routine' ? item.id : taskIdentifier(state, item)
  const stage = kind === 'routine' ? null : resolveStage(state, item.projectId, item.statusId)
  const moved = previous && previous.statusId !== item.statusId
  const previousStage = moved ? resolveStage(state, previous.projectId, previous.statusId) : null
  const renamed = previous && previous.title !== item.title
  const previousTitle = renamed ? previous.title.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE_LEN) : null
  let change = 'updated'
  if (!previous && kind !== 'notes') change = 'created'
  else if (previousStage && previousStage.category !== 'completed' && stage?.category === 'completed') change = 'completed'
  else if (moved) change = 'moved'
  else if (renamed) change = 'renamed'
  return {
    kind,
    title,
    identifier,
    stageName: stage?.name.replace(/\s+/g, ' ').trim() ?? null,
    change,
    ...(renamed && previous.projectId !== item.projectId ? { previousTitle } : renamed ? { renamedFrom: previousTitle } : {}),
  }
}

function countActiveTasks(state) {
  const stageById = new Map(state.stages.map(s => [s.id, s]))
  let count = 0
  for (const t of state.tasks) {
    const s = stageById.get(t.statusId)
    if (!s || !isClosedCategory(s.category)) count += 1
  }
  return count
}

function mapStageToProject(state, currentStageId, targetProjectId) {
  const currentStage = state.stages.find(s => s.id === currentStageId)
  const targetStages = stagesForProject(state, targetProjectId)
  return (currentStage && targetStages.find(s => stageKeyOf(s) === stageKeyOf(currentStage)))
    ?? (currentStage && targetStages.find(s => s.category === currentStage.category))
    ?? defaultStageForProject(state, targetProjectId)
    ?? targetStages[0]
}

function makeErr(path, code, extra = {}) {
  return {
    ok: false,
    error: {
      code,
      path,
      ...extra,
    },
  }
}

function errorSidecarPathOf(absPath) {
  const dir = dirname(absPath)
  const base = basename(absPath)
  if (base.endsWith('.notes.jsonl')) return join(dir, `${base.slice(0, -'.jsonl'.length)}.error.json`)
  const stem = base.replace(/\.[^.]+$/, '')
  return join(dir, `${stem}.error.json`)
}

function conflictSidecarPathOf(absPath) {
  const dir = dirname(absPath)
  const base = basename(absPath)
  const stem = base.replace(/\.[^.]+$/, '')
  return join(dir, `${stem}.conflict.md`)
}

function hasDomainData(state) {
  if (!state) return false
  if (state.tasks.length > 0 || state.labels.length > 0 || (state.routines?.length ?? 0) > 0) return true
  if (Object.keys(state.sessionLinks ?? {}).length > 0) return true
  if (Object.keys(state.assets ?? {}).length > 0) return true
  if (resolveTurnEndMove(state.settings) !== 'off') return true
  if (state.settings?.kickoffPromptTemplate) return true
  if (state.settings?.generateModel) return true
  if (state.settings?.generateSubtasks === true) return true
  if (state.settings?.snapshotPatchOnReview === true) return true
  if (state.projects.length !== 1) return true
  const only = state.projects[0]
  if (only && (
    only.id !== DEFAULT_PROJECT_ID
    || only.key !== 'TASK'
    || only.name !== 'General'
    || only.cwd !== null
    || only.nextNumber > 1
    || (only.staleGate && only.staleGate !== 'block')
    || (Array.isArray(only.requiredEvidences) && only.requiredEvidences.length > 0)
    || only.version > 1
  )) {
    return true
  }
  if (state.stages.length !== 5 || state.stages.some(s => s.projectId !== null || s.version > 1)) return true
  return state.rev > 1
}

export function createBoardFsStore({
  dshHome = getDshHomeDir(),
  bus = null,
  readState,
  mutateState,
  logger = null,
} = {}) {
  const resolvedHome = dshHome || getDshHomeDir()
  const root = join(resolvedHome, 'fs', 'board')
  const schemaDir = join(root, 'schema')
  const tasksDir = join(root, 'tasks')
  const routinesDir = join(root, 'routines')
  const sessionsDir = join(root, 'sessions')
  const migratedFile = join(root, '.migrated.json')
  const createdLogFile = join(tasksDir, '_created.jsonl')
  const runtimeFile = join(resolvedHome, 'ro', 'board', 'runtime.json')

  const echoSuppressor = createEchoSuppressor(5000)
  const reservedNumbers = new Map()
  const reservedUids = new Set()
  const pendingTimers = new Map()
  const watchers = []

  let canonicalRoot = root
  let disposed = false
  let watchChain = Promise.resolve()
  let createdLogChain = Promise.resolve()
  let runtimeTimer = null
  let runtimeChain = Promise.resolve()

  const canonicalSubdir = sub => join(canonicalRoot, sub)

  const writeErrorSidecar = async (targetPath, err) => {
    try {
      const sidecar = await assertRealpathWithin(canonicalRoot, errorSidecarPathOf(targetPath))
      await writeFileAtomic(sidecar, `${JSON.stringify({ ok: false, ...err }, null, 2)}\n`, {
        readOnly: false,
        echoSuppressor,
      })
    } catch {}
  }

  const clearErrorSidecar = async targetPath => {
    try {
      const sidecar = await assertRealpathWithin(canonicalRoot, errorSidecarPathOf(targetPath))
      await unlink(sidecar).catch(() => {})
    } catch {}
  }

  const writeConflictSidecar = async (targetPath, rawText) => {
    try {
      const sidecar = await assertRealpathWithin(canonicalRoot, conflictSidecarPathOf(targetPath))
      await writeFileAtomic(sidecar, rawText, { readOnly: false, echoSuppressor })
    } catch {}
  }

  const appendCreatedLog = entry => {
    const run = createdLogChain.then(async () => {
      if (disposed) return
      const logPath = join(canonicalSubdir('tasks'), '_created.jsonl')
      let lines = []
      try {
        const raw = await readFile(logPath, 'utf8')
        lines = raw.split('\n').map(l => l.trim()).filter(Boolean)
      } catch {}
      lines.push(JSON.stringify(entry))
      if (lines.length > MAX_CREATED_LOG) lines = lines.slice(-MAX_CREATED_LOG)
      await writeFileAtomic(logPath, `${lines.join('\n')}\n`, {
        readOnly: true,
        echoSuppressor,
      })
    }).catch(() => {})
    createdLogChain = run
    return run
  }

  const classifyPath = async candidatePath => {
    let canonicalTarget
    try {
      canonicalTarget = await assertRealpathWithin(canonicalRoot, candidatePath)
    } catch {
      return { kind: 'outside', canonicalTarget: String(candidatePath ?? '') }
    }
    if (isProtectedReadOnlyPath(canonicalTarget, resolvedHome)) {
      return { kind: 'read_only', canonicalTarget }
    }
    const rel = relative(canonicalRoot, canonicalTarget).split(sep).join('/')
    if (rel === 'schema/projects.yaml') return { kind: 'schema_projects', canonicalTarget, rel }
    if (rel === 'schema/stages.yaml') return { kind: 'schema_stages', canonicalTarget, rel }
    if (rel === 'schema/labels.yaml') return { kind: 'schema_labels', canonicalTarget, rel }
    if (rel === 'schema/settings.yaml') return { kind: 'schema_settings', canonicalTarget, rel }
    if (rel === 'schema/assets.json') return { kind: 'read_only', canonicalTarget, rel }
    if (rel === 'patches' || rel.startsWith('patches/')) return { kind: 'read_only', canonicalTarget, rel }
    if (rel.startsWith('tasks/')) {
      const name = rel.slice('tasks/'.length)
      if (name.includes('/')) return { kind: 'invalid_path', canonicalTarget, rel }
      if (name === '_created.jsonl' || name.endsWith('.error.json') || name.endsWith('.conflict.md')) {
        return { kind: 'read_only', canonicalTarget, rel }
      }
      const draftMatch = DRAFT_TASK_RE.exec(name)
      if (draftMatch) {
        return { kind: 'create_task', canonicalTarget, rel, slug: draftMatch[1], draftName: name }
      }
      const taskMatch = TASK_MD_RE.exec(name)
      if (taskMatch) {
        return {
          kind: 'update_task',
          canonicalTarget,
          rel,
          key: taskMatch[1],
          number: Number(taskMatch[2]),
          identifier: `${taskMatch[1]}-${taskMatch[2]}`,
        }
      }
      const notesMatch = TASK_NOTES_RE.exec(name)
      if (notesMatch) {
        return {
          kind: 'update_notes',
          canonicalTarget,
          rel,
          key: notesMatch[1],
          number: Number(notesMatch[2]),
          identifier: `${notesMatch[1]}-${notesMatch[2]}`,
        }
      }
      return { kind: 'invalid_path', canonicalTarget, rel }
    }
    if (rel.startsWith('routines/')) {
      const name = rel.slice('routines/'.length)
      if (name.includes('/')) return { kind: 'invalid_path', canonicalTarget, rel }
      if (name.endsWith('.error.json') || name.endsWith('.conflict.md')) {
        return { kind: 'read_only', canonicalTarget, rel }
      }
      const routineMatch = ROUTINE_MD_RE.exec(name)
      if (routineMatch) {
        return { kind: 'routine', canonicalTarget, rel, routineId: routineMatch[1] }
      }
      return { kind: 'invalid_path', canonicalTarget, rel }
    }
    if (rel.startsWith('sessions/')) {
      const name = rel.slice('sessions/'.length)
      if (name.includes('/')) return { kind: 'invalid_path', canonicalTarget, rel }
      if (name.endsWith('.error.json') || name.endsWith('.conflict.md')) {
        return { kind: 'read_only', canonicalTarget, rel }
      }
      const sessMatch = SESSION_JSON_RE.exec(name)
      if (sessMatch) {
        return { kind: 'session', canonicalTarget, rel, safeSessionId: sessMatch[1] }
      }
      return { kind: 'invalid_path', canonicalTarget, rel }
    }
    if (rel.startsWith('chief-of-staff/')) {
      const cosNoteMatch = COS_WORKER_NOTE_REL_RE.exec(rel)
      if (cosNoteMatch && !cosNoteMatch[2].includes('..') && !cosNoteMatch[2].endsWith('.conflict.md')) {
        return {
          kind: 'cos_worker_note',
          canonicalTarget,
          rel,
          deskId: cosNoteMatch[1],
          noteName: cosNoteMatch[2],
        }
      }
      if (COS_WIKI_REL_RE.test(rel)) {
        return {
          kind: 'read_only',
          canonicalTarget,
          rel,
          hint: 'Desk wiki files are managed by chief-of-staff and read-only via direct file writes. Use the cos_wiki tool to update the desk wiki, or write worker notes under worker-notes/*.md.',
        }
      }
      return { kind: 'invalid_path', canonicalTarget, rel }
    }
    return { kind: 'invalid_path', canonicalTarget, rel }
  }

  const withReservedNumbers = state => {
    let changed = false
    const projects = state.projects.map(project => {
      const floor = reservedNumbers.get(project.id)
      if (!floor || floor <= project.nextNumber) return project
      changed = true
      return { ...project, nextNumber: floor }
    })
    if (!changed && !state.pendingDiskSync) return state
    const current = { ...state, projects: changed ? projects : state.projects }
    delete current.pendingDiskSync
    return current
  }

  const allocateNumber = (state, projectId) => {
    const num = allocateTaskNumber(state, projectId, reservedNumbers.get(projectId) ?? 1)
    reservedNumbers.set(projectId, num + 1)
    return num
  }

  const allocateTaskUid = state => {
    const existing = new Set(state.tasks.map(t => t.id))
    for (const uid of reservedUids) existing.add(uid)
    const uid = makeId('tsk', existing)
    reservedUids.add(uid)
    return uid
  }

  const validateLinks = (rawLinks, path, line, projectCwd) => {
    if (rawLinks === undefined || rawLinks === null) return { ok: true, links: [] }
    if (!Array.isArray(rawLinks)) {
      return makeErr(path, 'invalid_field', {
        line,
        field: 'links',
        got: typeof rawLinks,
        hint: 'links must be an array of { id?, kind, ref, subtype?, title?, cwd?, addedAt? }.',
      })
    }
    if (rawLinks.length > MAX_LINKS_PER_TASK) {
      return makeErr(path, 'size_limit_exceeded', {
        line,
        field: 'links',
        got: rawLinks.length,
        hint: `At most ${MAX_LINKS_PER_TASK} links allowed per task.`,
      })
    }
    const now = Date.now()
    const out = []
    const seen = new Set()
    for (let i = 0; i < rawLinks.length; i += 1) {
      const raw = rawLinks[i]
      if (!isRecord(raw)) {
        return makeErr(path, 'invalid_field', {
          line,
          field: `links[${i}]`,
          got: raw,
          hint: 'Each link must be an object with kind and ref.',
        })
      }
      if (typeof raw.kind !== 'string' || !LINK_KINDS.includes(raw.kind)) {
        return makeErr(path, 'invalid_field', {
          line,
          field: 'links[].kind',
          got: raw.kind ?? null,
          allowed: LINK_KINDS,
          hint: `links[].kind must be one of ${LINK_KINDS.join(', ')}.`,
        })
      }
      if (typeof raw.ref !== 'string' || !raw.ref.trim()) {
        return makeErr(path, 'missing_field', {
          line,
          field: 'links[].ref',
          hint: 'Each link requires a non-empty ref string.',
        })
      }
      let ref = raw.ref.trim()
      if (raw.kind === 'github') {
        if (!/^https?:\/\/\S/i.test(ref)) {
          return makeErr(path, 'invalid_field', {
            line,
            field: 'links[].ref',
            got: ref,
            hint: 'github link ref must be an http:// or https:// URL.',
          })
        }
      } else if (raw.kind === 'artifact') {
        if (!ARTIFACT_ID_RE.test(ref)) {
          return makeErr(path, 'invalid_field', {
            line,
            field: 'links[].ref',
            got: ref,
            hint: 'Use a bare artifact ID.',
          })
        }
      } else {
        ref = ref.replaceAll('\\', '/')
        if (ref.startsWith('./')) ref = ref.slice(2)
      }
      if (ref.length > MAX_LINK_REF_LEN) {
        return makeErr(path, 'size_limit_exceeded', {
          line,
          field: 'links[].ref',
          got: ref.length,
          hint: `Link ref exceeds ${MAX_LINK_REF_LEN} characters.`,
        })
      }
      let subtype
      if (raw.kind === 'github') {
        if (raw.subtype !== undefined && raw.subtype !== null && !GITHUB_SUBTYPES.includes(raw.subtype)) {
          return makeErr(path, 'invalid_field', {
            line,
            field: 'links[].subtype',
            got: raw.subtype,
            allowed: GITHUB_SUBTYPES,
            hint: `github link subtype must be one of ${GITHUB_SUBTYPES.join(', ')}.`,
          })
        }
        subtype = inferGithubSubtype(ref, raw.subtype)
      } else if (raw.subtype !== undefined && raw.subtype !== null) {
        return makeErr(path, 'invalid_field', {
          line,
          field: 'links[].subtype',
          got: raw.subtype,
          allowed: [],
          hint: 'subtype is only allowed when links[].kind is "github".',
        })
      }
      const key = `${raw.kind}:${ref}`
      if (seen.has(key)) continue
      seen.add(key)
      const id = typeof raw.id === 'string' && SAFE_ENTITY_ID_RE.test(raw.id) ? raw.id : makeId('lnk')
      const title = typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim().slice(0, MAX_LINK_TITLE_LEN)
        : (basename(ref) || ref).slice(0, MAX_LINK_TITLE_LEN)
      const cwd = raw.kind !== 'file'
        ? null
        : (raw.cwd !== undefined && raw.cwd !== null
          ? normalizeCwd(String(raw.cwd))
          : (!ref.startsWith('/') ? projectCwd : null))
      const addedAt = Number.isFinite(raw.addedAt) ? Math.trunc(raw.addedAt) : now
      out.push({
        id,
        kind: raw.kind,
        ref,
        title,
        ...(subtype ? { subtype } : {}),
        ...(cwd ? { cwd } : {}),
        addedAt,
      })
    }
    return { ok: true, links: out }
  }

  const validateEvidences = (rawEvidences, path, line) => {
    if (rawEvidences === undefined || rawEvidences === null) return { ok: true, evidences: [] }
    if (!Array.isArray(rawEvidences)) {
      return makeErr(path, 'invalid_field', {
        line,
        field: 'evidences',
        got: typeof rawEvidences,
        hint: 'evidences must be an array of { id?, kind, summary, uri?, author?, verifiedAt? }.',
      })
    }
    if (rawEvidences.length > MAX_EVIDENCES_PER_TASK) {
      return makeErr(path, 'size_limit_exceeded', {
        line,
        field: 'evidences',
        got: rawEvidences.length,
        hint: `At most ${MAX_EVIDENCES_PER_TASK} evidences allowed per task.`,
      })
    }
    const now = Date.now()
    const out = []
    const seenIds = new Set()
    for (let i = 0; i < rawEvidences.length; i += 1) {
      const raw = rawEvidences[i]
      if (!isRecord(raw)) {
        return makeErr(path, 'invalid_field', {
          line,
          field: `evidences[${i}]`,
          got: raw,
          hint: 'Each evidence must be an object with kind and summary.',
        })
      }
      const kind = typeof raw.kind === 'string' ? raw.kind.trim().toLowerCase() : ''
      if (!EVIDENCE_KIND_RE.test(kind)) {
        return makeErr(path, 'invalid_field', {
          line,
          field: 'evidences[].kind',
          got: raw.kind ?? null,
          hint: 'Evidence kind must match ^[a-z0-9][a-z0-9_-]{0,31}$.',
        })
      }
      if (typeof raw.summary !== 'string' || !raw.summary.trim()) {
        return makeErr(path, 'missing_field', {
          line,
          field: 'evidences[].summary',
          hint: 'Each evidence requires a non-empty summary string.',
        })
      }
      const summary = raw.summary.trim()
      if (summary.length > MAX_EVIDENCE_SUMMARY_LEN) {
        return makeErr(path, 'size_limit_exceeded', {
          line,
          field: 'evidences[].summary',
          got: summary.length,
          hint: `Evidence summary exceeds ${MAX_EVIDENCE_SUMMARY_LEN} characters.`,
        })
      }
      let uri = null
      if (raw.uri !== undefined && raw.uri !== null && raw.uri !== '') {
        if (typeof raw.uri !== 'string') {
          return makeErr(path, 'invalid_field', {
            line,
            field: 'evidences[].uri',
            got: typeof raw.uri,
            hint: 'Evidence uri must be a string or null.',
          })
        }
        const trimmedUri = raw.uri.trim()
        if (trimmedUri.length > MAX_EVIDENCE_URI_LEN) {
          return makeErr(path, 'size_limit_exceeded', {
            line,
            field: 'evidences[].uri',
            got: trimmedUri.length,
            hint: `Evidence uri exceeds ${MAX_EVIDENCE_URI_LEN} characters.`,
          })
        }
        uri = trimmedUri || null
      }
      const author = raw.author === undefined || raw.author === null ? 'agent' : raw.author
      if (author !== 'agent' && author !== 'user') {
        return makeErr(path, 'invalid_field', {
          line,
          field: 'evidences[].author',
          got: author,
          allowed: ['agent', 'user'],
          hint: 'Evidence author must be "agent" or "user".',
        })
      }
      const id = typeof raw.id === 'string' && SAFE_ENTITY_ID_RE.test(raw.id.trim())
        ? raw.id.trim()
        : makeId('evd', seenIds)
      if (seenIds.has(id)) {
        return makeErr(path, 'invalid_field', {
          line,
          field: 'evidences[].id',
          got: id,
          hint: `Duplicate evidence id "${id}".`,
        })
      }
      seenIds.add(id)
      const attachments = []
      if (raw.attachments !== undefined && raw.attachments !== null) {
        if (!Array.isArray(raw.attachments)) {
          return makeErr(path, 'invalid_field', {
            line,
            field: 'evidences[].attachments',
            got: typeof raw.attachments,
            hint: 'evidences[].attachments must be an array of { kind, ref, title?, cwd? }.',
          })
        }
        if (raw.attachments.length > MAX_ATTACHMENTS_PER_EVIDENCE) {
          return makeErr(path, 'size_limit_exceeded', {
            line,
            field: 'evidences[].attachments',
            got: raw.attachments.length,
            hint: `At most ${MAX_ATTACHMENTS_PER_EVIDENCE} attachments allowed per evidence.`,
          })
        }
        const seenAttachments = new Set()
        for (let j = 0; j < raw.attachments.length; j += 1) {
          const attRaw = raw.attachments[j]
          if (!isRecord(attRaw)) {
            return makeErr(path, 'invalid_field', {
              line,
              field: `evidences[${i}].attachments[${j}]`,
              got: attRaw,
              hint: 'Each attachment must be an object with kind and ref.',
            })
          }
          const attKind = typeof attRaw.kind === 'string' ? attRaw.kind.trim().toLowerCase() : ''
          if (!EVIDENCE_ATTACHMENT_KINDS.includes(attKind)) {
            return makeErr(path, 'invalid_field', {
              line,
              field: 'evidences[].attachments[].kind',
              got: attRaw.kind ?? null,
              allowed: EVIDENCE_ATTACHMENT_KINDS,
              hint: `evidences[].attachments[].kind must be one of ${EVIDENCE_ATTACHMENT_KINDS.join(', ')}.`,
            })
          }
          if (typeof attRaw.ref !== 'string' || !attRaw.ref.trim()) {
            return makeErr(path, 'missing_field', {
              line,
              field: 'evidences[].attachments[].ref',
              hint: 'Each evidence attachment requires a non-empty ref string.',
            })
          }
          if (attRaw.ref.includes('\0') || hasControlChar(attRaw.ref.trim())) {
            return makeErr(path, 'invalid_field', {
              line,
              field: 'evidences[].attachments[].ref',
              got: attRaw.ref,
              hint: 'Attachment ref cannot contain control characters or null bytes.',
            })
          }
          let attRef = attRaw.ref.trim()
          if (attKind === 'url') {
            if (!/^https?:\/\/\S/i.test(attRef)) {
              return makeErr(path, 'invalid_field', {
                line,
                field: 'evidences[].attachments[].ref',
                got: attRef,
                hint: 'URL attachment ref must start with http:// or https://.',
              })
            }
          } else if (attKind === 'artifact') {
            if (!ARTIFACT_ID_RE.test(attRef)) {
              return makeErr(path, 'invalid_field', {
                line,
                field: 'evidences[].attachments[].ref',
                got: attRef,
                hint: 'Use a bare artifact ID.',
              })
            }
          } else if (attKind === 'file' || attKind === 'image') {
            if (/^(?:javascript|data|vbscript):/i.test(attRef)) {
              return makeErr(path, 'invalid_field', {
                line,
                field: 'evidences[].attachments[].ref',
                got: attRef,
                hint: 'Unsupported URL scheme in attachment ref.',
              })
            }
            if (!attRef.startsWith('/task-board/asset?id=') && !/^https?:\/\//i.test(attRef)) {
              attRef = attRef.replaceAll('\\', '/')
              if (attRef.startsWith('./')) attRef = attRef.slice(2)
              if (!attRef) {
                return makeErr(path, 'missing_field', {
                  line,
                  field: 'evidences[].attachments[].ref',
                  hint: 'Each evidence attachment requires a non-empty ref string.',
                })
              }
            }
          }
          if (attRef.length > MAX_LINK_REF_LEN) {
            return makeErr(path, 'size_limit_exceeded', {
              line,
              field: 'evidences[].attachments[].ref',
              got: attRef.length,
              hint: `Attachment ref exceeds ${MAX_LINK_REF_LEN} characters.`,
            })
          }
          let attTitle
          if (attRaw.title !== undefined && attRaw.title !== null && attRaw.title !== '') {
            if (typeof attRaw.title !== 'string') {
              return makeErr(path, 'invalid_field', {
                line,
                field: 'evidences[].attachments[].title',
                got: typeof attRaw.title,
                hint: 'Attachment title must be a string.',
              })
            }
            const trimmedTitle = attRaw.title.trim()
            if (trimmedTitle.length > MAX_LINK_TITLE_LEN) {
              return makeErr(path, 'size_limit_exceeded', {
                line,
                field: 'evidences[].attachments[].title',
                got: trimmedTitle.length,
                hint: `Attachment title exceeds ${MAX_LINK_TITLE_LEN} characters.`,
              })
            }
            if (trimmedTitle) attTitle = trimmedTitle
          }
          if (attRaw.subtype !== undefined && attRaw.subtype !== null && attRaw.subtype !== '') {
            return makeErr(path, 'invalid_field', {
              line,
              field: 'evidences[].attachments[].subtype',
              got: attRaw.subtype,
              allowed: [],
              hint: 'Evidence attachments do not support subtype.',
            })
          }
          let attCwd = null
          if (attRaw.cwd !== undefined && attRaw.cwd !== null && attRaw.cwd !== '') {
            if (typeof attRaw.cwd !== 'string') {
              return makeErr(path, 'invalid_field', {
                line,
                field: 'evidences[].attachments[].cwd',
                got: typeof attRaw.cwd,
                hint: 'Attachment cwd must be a string or null.',
              })
            }
            if (attKind === 'file' || attKind === 'image') {
              attCwd = normalizeCwd(attRaw.cwd)
            }
          }
          const attKey = `${attKind}:${attRef}`
          if (seenAttachments.has(attKey)) continue
          seenAttachments.add(attKey)
          attachments.push({
            kind: attKind,
            ref: attRef,
            ...(attTitle ? { title: attTitle } : {}),
            ...(attCwd ? { cwd: attCwd } : {}),
          })
        }
      }
      const verifiedAt = Number.isFinite(raw.verifiedAt) ? Math.trunc(raw.verifiedAt) : now
      out.push({
        id,
        kind,
        summary,
        uri,
        author,
        verifiedAt,
        ...(attachments.length > 0 ? { attachments } : {}),
      })
    }
    return { ok: true, evidences: out }
  }

  const validateProjectsFile = (state, path, rawText) => {
    let parsed
    try {
      parsed = parseYaml(rawText)
    } catch (error) {
      return makeErr(path, 'invalid_yaml', {
        line: error instanceof YamlParseError ? error.line : 1,
        hint: error?.message || 'Invalid YAML in schema/projects.yaml.',
      })
    }
    const rawList = Array.isArray(parsed) ? parsed : (isRecord(parsed) ? parsed.projects : null)
    if (!Array.isArray(rawList)) {
      return makeErr(path, 'missing_field', {
        field: 'projects',
        hint: 'schema/projects.yaml must contain a top-level projects array.',
      })
    }
    if (rawList.length === 0) {
      return makeErr(path, 'invalid_field', {
        field: 'projects',
        got: 0,
        hint: 'At least one project must exist.',
      })
    }
    if (rawList.length > MAX_PROJECTS) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'projects',
        got: rawList.length,
        hint: `At most ${MAX_PROJECTS} projects allowed.`,
      })
    }
    const prevById = new Map(state.projects.map(p => [p.id, p]))
    const seenIds = new Set()
    const seenKeys = new Set()
    const seenCwds = new Set()
    const projects = []
    for (let i = 0; i < rawList.length; i += 1) {
      const item = rawList[i]
      if (!isRecord(item)) {
        return makeErr(path, 'invalid_field', { field: `projects[${i}]`, hint: 'Each project must be a YAML object.' })
      }
      const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : makeId('prj', seenIds)
      if (!SAFE_ENTITY_ID_RE.test(id)) {
        return makeErr(path, 'invalid_id', { field: 'id', got: id, hint: 'Project id must match ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$.' })
      }
      if (seenIds.has(id)) {
        return makeErr(path, 'invalid_field', { field: 'id', got: id, hint: `Duplicate project id "${id}".` })
      }
      if (typeof item.key !== 'string' || !KEY_RE.test(item.key.trim().toUpperCase())) {
        return makeErr(path, 'invalid_field', {
          field: 'key',
          got: item.key ?? null,
          hint: 'Project key must match ^[A-Z][A-Z0-9_]{1,11}$.',
        })
      }
      const key = item.key.trim().toUpperCase()
      if (seenKeys.has(key)) {
        return makeErr(path, 'invalid_field', { field: 'key', got: key, hint: `Duplicate project key "${key}".` })
      }
      if (typeof item.name !== 'string' || !item.name.trim()) {
        return makeErr(path, 'missing_field', { field: 'name', hint: 'Project name must be a non-empty string.' })
      }
      if (item.name.trim().length > MAX_NAME_LEN) {
        return makeErr(path, 'size_limit_exceeded', { field: 'name', got: item.name.trim().length, hint: `Project name must be <= ${MAX_NAME_LEN} chars.` })
      }
      const prev = prevById.get(id)
      const colorRaw = item.color === undefined || item.color === null ? (prev?.color ?? '#7c3aed') : String(item.color).trim()
      if (!COLOR_RE.test(colorRaw)) {
        return makeErr(path, 'invalid_field', { field: 'color', got: item.color, hint: 'Project color must be a 6-digit hex color like #7c3aed.' })
      }
      if (item.cwd !== undefined && item.cwd !== null && typeof item.cwd !== 'string') {
        return makeErr(path, 'invalid_field', { field: 'cwd', got: typeof item.cwd, hint: 'Project cwd must be a path string or null.' })
      }
      const cwd = normalizeCwd(item.cwd)
      if (cwd && seenCwds.has(cwd)) {
        return makeErr(path, 'invalid_field', { field: 'cwd', got: cwd, hint: `Another project already tracks "${cwd}".` })
      }
      const maxTaskNum = state.tasks
        .filter(t => t.projectId === id)
        .reduce((acc, t) => Math.max(acc, t.number), 0)
      const rawNext = item.nextNumber === undefined || item.nextNumber === null ? (prev?.nextNumber ?? 1) : item.nextNumber
      if (!Number.isInteger(rawNext) || rawNext < 1) {
        return makeErr(path, 'invalid_field', { field: 'nextNumber', got: rawNext, hint: 'nextNumber must be a positive integer.' })
      }
      const nextNumber = Math.max(rawNext, maxTaskNum + 1, reservedNumbers.get(id) ?? 1)
      const rawVer = item.version === undefined || item.version === null ? (prev?.version ?? 1) : item.version
      if (!Number.isInteger(rawVer) || rawVer < 1) {
        return makeErr(path, 'invalid_field', { field: 'version', got: rawVer, hint: 'version must be a positive integer.' })
      }
      const rawStaleGate = item.staleGate === undefined || item.staleGate === null
        ? (prev?.staleGate ?? 'block')
        : item.staleGate
      if (typeof rawStaleGate !== 'string' || !STALE_GATES.includes(rawStaleGate.trim())) {
        return makeErr(path, 'invalid_field', {
          field: 'staleGate',
          got: rawStaleGate,
          allowed: STALE_GATES,
          hint: `staleGate must be one of ${STALE_GATES.join(', ')}.`,
        })
      }
      const staleGate = rawStaleGate.trim()
      let requiredEvidences = Array.isArray(prev?.requiredEvidences) ? [...prev.requiredEvidences] : []
      if (item.requiredEvidences !== undefined) {
        if (item.requiredEvidences === null) {
          requiredEvidences = []
        } else if (!Array.isArray(item.requiredEvidences)) {
          return makeErr(path, 'invalid_field', {
            field: 'requiredEvidences',
            got: typeof item.requiredEvidences,
            hint: 'requiredEvidences must be an array of evidence kind slugs.',
          })
        } else {
          const dedup = []
          const seenEv = new Set()
          for (const rawSlug of item.requiredEvidences) {
            if (typeof rawSlug !== 'string') {
              return makeErr(path, 'invalid_field', {
                field: 'requiredEvidences',
                got: rawSlug,
                hint: 'Each required evidence kind must be a string slug.',
              })
            }
            const slug = rawSlug.trim().toLowerCase()
            if (!slug) continue
            if (!EVIDENCE_KIND_RE.test(slug)) {
              return makeErr(path, 'invalid_field', {
                field: 'requiredEvidences',
                got: rawSlug,
                hint: 'Each required evidence kind must match ^[a-z0-9][a-z0-9_-]{0,31}$.',
              })
            }
            if (seenEv.has(slug)) continue
            if (dedup.length >= MAX_REQUIRED_EVIDENCES) {
              return makeErr(path, 'size_limit_exceeded', {
                field: 'requiredEvidences',
                got: item.requiredEvidences.length,
                hint: `At most ${MAX_REQUIRED_EVIDENCES} required evidences allowed per project.`,
              })
            }
            seenEv.add(slug)
            dedup.push(slug)
          }
          requiredEvidences = dedup
        }
      }
      const changed = !prev
        || prev.key !== key
        || prev.name !== item.name.trim()
        || prev.cwd !== cwd
        || prev.color !== colorRaw.toLowerCase()
        || (prev.staleGate ?? 'block') !== staleGate
        || JSON.stringify(prev.requiredEvidences ?? []) !== JSON.stringify(requiredEvidences)
      const version = prev && changed && rawVer === prev.version ? prev.version + 1 : rawVer
      seenIds.add(id)
      seenKeys.add(key)
      if (cwd) seenCwds.add(cwd)
      projects.push({
        id,
        key,
        name: item.name.trim(),
        color: colorRaw.toLowerCase(),
        cwd,
        nextNumber,
        staleGate,
        requiredEvidences,
        version,
      })
    }
    for (const task of state.tasks) {
      if (!seenIds.has(task.projectId)) {
        return makeErr(path, 'invalid_field', {
          field: 'projects',
          got: task.projectId,
          hint: `Project "${task.projectId}" still has tasks; move or close/reassign them before removing the project.`,
        })
      }
    }
    const normalizedText = serializeProjectsYaml(projects)
    return {
      ok: true,
      canonicalPath: path,
      normalizedText,
      meta: { kind: 'schema_projects', projects },
      receipt: { count: projects.length },
    }
  }

  const validateStagesFile = (state, path, rawText) => {
    let parsed
    try {
      parsed = parseYaml(rawText)
    } catch (error) {
      return makeErr(path, 'invalid_yaml', {
        line: error instanceof YamlParseError ? error.line : 1,
        hint: error?.message || 'Invalid YAML in schema/stages.yaml.',
      })
    }
    const rawList = Array.isArray(parsed) ? parsed : (isRecord(parsed) ? parsed.stages : null)
    if (!Array.isArray(rawList)) {
      return makeErr(path, 'missing_field', {
        field: 'stages',
        hint: 'schema/stages.yaml must contain a top-level stages array.',
      })
    }
    if (rawList.length === 0 || rawList.length > MAX_STAGES) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'stages',
        got: rawList.length,
        hint: `Stages count must be between 1 and ${MAX_STAGES}.`,
      })
    }
    const projectIds = new Set(state.projects.map(p => p.id))
    const prevById = new Map(state.stages.map(s => [s.id, s]))
    const seenIds = new Set()
    const seenNamesByScope = new Set()
    const stages = []
    for (let i = 0; i < rawList.length; i += 1) {
      const item = rawList[i]
      if (!isRecord(item)) {
        return makeErr(path, 'invalid_field', { field: `stages[${i}]`, hint: 'Each stage must be a YAML object.' })
      }
      const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : makeId('stg', seenIds)
      if (!SAFE_ENTITY_ID_RE.test(id)) {
        return makeErr(path, 'invalid_id', { field: 'id', got: id, hint: 'Stage id must match ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$.' })
      }
      if (seenIds.has(id)) {
        return makeErr(path, 'invalid_field', { field: 'id', got: id, hint: `Duplicate stage id "${id}".` })
      }
      const projectId = item.projectId === undefined || item.projectId === null || item.projectId === '' ? null : String(item.projectId).trim()
      if (projectId !== null && !projectIds.has(projectId)) {
        return makeErr(path, 'invalid_field', {
          field: 'projectId',
          got: projectId,
          allowed: [null, ...projectIds],
          hint: 'Stage projectId must be null (global) or an existing project id.',
        })
      }
      if (typeof item.name !== 'string' || !item.name.trim()) {
        return makeErr(path, 'missing_field', { field: 'name', hint: 'Stage name must be a non-empty string.' })
      }
      const name = item.name.trim()
      if (name.length > MAX_NAME_LEN) {
        return makeErr(path, 'size_limit_exceeded', { field: 'name', got: name.length, hint: `Stage name must be <= ${MAX_NAME_LEN} chars.` })
      }
      const nameScopeKey = `${projectId ?? '*'}::${asciiLower(name)}`
      if (seenNamesByScope.has(nameScopeKey)) {
        return makeErr(path, 'invalid_field', { field: 'name', got: name, hint: `Duplicate stage name "${name}" in the same scope.` })
      }
      if (typeof item.category !== 'string' || !STAGE_CATEGORIES.includes(item.category)) {
        return makeErr(path, 'invalid_field', {
          field: 'category',
          got: item.category ?? null,
          allowed: STAGE_CATEGORIES,
          hint: `Stage category must be one of ${STAGE_CATEGORIES.join(', ')} (there is no backlog category).`,
        })
      }
      const prev = prevById.get(id)
      const colorRaw = item.color === undefined || item.color === null ? (prev?.color ?? '#6b7280') : String(item.color).trim()
      if (!COLOR_RE.test(colorRaw)) {
        return makeErr(path, 'invalid_field', { field: 'color', got: item.color, hint: 'Stage color must be a 6-digit hex color like #6b7280.' })
      }
      const position = item.position === undefined || item.position === null ? i : item.position
      if (typeof position !== 'number' || !Number.isFinite(position)) {
        return makeErr(path, 'invalid_field', { field: 'position', got: position, hint: 'Stage position must be a finite number.' })
      }
      const collapsedByDefault = item.collapsedByDefault === true
      const rawVer = item.version === undefined || item.version === null ? (prev?.version ?? 1) : item.version
      if (!Number.isInteger(rawVer) || rawVer < 1) {
        return makeErr(path, 'invalid_field', { field: 'version', got: rawVer, hint: 'version must be a positive integer.' })
      }
      const changed = !prev || prev.name !== name || prev.category !== item.category || prev.color !== colorRaw.toLowerCase() || prev.position !== position || prev.collapsedByDefault !== collapsedByDefault
      const version = prev && changed && rawVer === prev.version ? prev.version + 1 : rawVer
      seenIds.add(id)
      seenNamesByScope.add(nameScopeKey)
      stages.push({
        id,
        projectId,
        name,
        category: item.category,
        color: colorRaw.toLowerCase(),
        position,
        collapsedByDefault,
        version,
      })
    }
    if (!stages.some(s => s.projectId === null)) {
      return makeErr(path, 'invalid_field', {
        field: 'stages',
        hint: 'At least one global stage (projectId: null) is required.',
      })
    }
    for (const task of state.tasks) {
      if (!seenIds.has(task.statusId)) {
        return makeErr(path, 'invalid_field', {
          field: 'stages',
          got: task.statusId,
          hint: `Stage "${task.statusId}" is still used by existing tasks; move those tasks before removing the stage.`,
        })
      }
    }
    const sorted = sortStages(stages)
    return {
      ok: true,
      canonicalPath: path,
      normalizedText: serializeStagesYaml(sorted),
      meta: { kind: 'schema_stages', stages: sorted },
      receipt: { count: sorted.length },
    }
  }

  const validateLabelsFile = (state, path, rawText) => {
    let parsed
    try {
      parsed = parseYaml(rawText)
    } catch (error) {
      return makeErr(path, 'invalid_yaml', {
        line: error instanceof YamlParseError ? error.line : 1,
        hint: error?.message || 'Invalid YAML in schema/labels.yaml.',
      })
    }
    const rawList = Array.isArray(parsed) ? parsed : (isRecord(parsed) ? parsed.labels : null)
    if (!Array.isArray(rawList)) {
      return makeErr(path, 'missing_field', {
        field: 'labels',
        hint: 'schema/labels.yaml must contain a top-level labels array.',
      })
    }
    if (rawList.length > MAX_LABELS) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'labels',
        got: rawList.length,
        hint: `At most ${MAX_LABELS} labels allowed.`,
      })
    }
    const projectIds = new Set(state.projects.map(p => p.id))
    const prevById = new Map(state.labels.map(l => [l.id, l]))
    const seenIds = new Set()
    const seenNamesByScope = new Set()
    const labels = []
    for (let i = 0; i < rawList.length; i += 1) {
      const item = rawList[i]
      if (!isRecord(item)) {
        return makeErr(path, 'invalid_field', { field: `labels[${i}]`, hint: 'Each label must be a YAML object.' })
      }
      const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : makeId('lbl', seenIds)
      if (!SAFE_ENTITY_ID_RE.test(id)) {
        return makeErr(path, 'invalid_id', { field: 'id', got: id, hint: 'Label id must match ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$.' })
      }
      if (seenIds.has(id)) {
        return makeErr(path, 'invalid_field', { field: 'id', got: id, hint: `Duplicate label id "${id}".` })
      }
      const projectId = item.projectId === undefined || item.projectId === null || item.projectId === '' ? null : String(item.projectId).trim()
      if (projectId !== null && !projectIds.has(projectId)) {
        return makeErr(path, 'invalid_field', {
          field: 'projectId',
          got: projectId,
          allowed: [null, ...projectIds],
          hint: 'Label projectId must be null (global) or an existing project id.',
        })
      }
      if (typeof item.name !== 'string' || !item.name.trim()) {
        return makeErr(path, 'missing_field', { field: 'name', hint: 'Label name must be a non-empty string.' })
      }
      const name = item.name.trim()
      if (name.length > MAX_NAME_LEN) {
        return makeErr(path, 'size_limit_exceeded', { field: 'name', got: name.length, hint: `Label name must be <= ${MAX_NAME_LEN} chars.` })
      }
      const scopeKey = `${projectId ?? '*'}::${asciiLower(name)}`
      if (seenNamesByScope.has(scopeKey)) {
        return makeErr(path, 'invalid_field', { field: 'name', got: name, hint: `Duplicate label "${name}" in the same scope.` })
      }
      const prev = prevById.get(id)
      const colorRaw = item.color === undefined || item.color === null ? (prev?.color ?? '#7c3aed') : String(item.color).trim()
      if (!COLOR_RE.test(colorRaw)) {
        return makeErr(path, 'invalid_field', { field: 'color', got: item.color, hint: 'Label color must be a 6-digit hex color like #7c3aed.' })
      }
      const rawVer = item.version === undefined || item.version === null ? (prev?.version ?? 1) : item.version
      if (!Number.isInteger(rawVer) || rawVer < 1) {
        return makeErr(path, 'invalid_field', { field: 'version', got: rawVer, hint: 'version must be a positive integer.' })
      }
      const changed = !prev || prev.name !== name || prev.color !== colorRaw.toLowerCase() || prev.projectId !== projectId
      const version = prev && changed && rawVer === prev.version ? prev.version + 1 : rawVer
      seenIds.add(id)
      seenNamesByScope.add(scopeKey)
      labels.push({
        id,
        projectId,
        name,
        color: colorRaw.toLowerCase(),
        version,
      })
    }
    return {
      ok: true,
      canonicalPath: path,
      normalizedText: serializeLabelsYaml(labels),
      meta: { kind: 'schema_labels', labels },
      receipt: { count: labels.length },
    }
  }

  const validateSettingsFile = (path, rawText) => {
    let parsed
    try {
      parsed = parseYaml(rawText)
    } catch (error) {
      return makeErr(path, 'invalid_yaml', {
        line: error instanceof YamlParseError ? error.line : 1,
        hint: error?.message || 'Invalid YAML in schema/settings.yaml.',
      })
    }
    if (!isRecord(parsed)) {
      return makeErr(path, 'invalid_yaml', { line: 1, hint: 'schema/settings.yaml must be a YAML mapping object.' })
    }
    if (parsed.turnEndMove !== undefined) {
      try {
        normalizeTurnEndMove(parsed.turnEndMove, { strict: true })
      } catch (error) {
        return makeErr(path, 'invalid_field', {
          field: 'turnEndMove',
          got: parsed.turnEndMove,
          allowed: TURN_END_MOVES,
          hint: error?.message || `turnEndMove must be one of ${TURN_END_MOVES.join(', ')}.`,
        })
      }
    }
    if (parsed.autoMoveToReviewOnTurnEnd !== undefined && typeof parsed.autoMoveToReviewOnTurnEnd !== 'boolean') {
      return makeErr(path, 'invalid_field', {
        field: 'autoMoveToReviewOnTurnEnd',
        got: parsed.autoMoveToReviewOnTurnEnd,
        allowed: [true, false],
        hint: 'autoMoveToReviewOnTurnEnd must be a boolean.',
      })
    }
    if (
      parsed.kickoffPromptTemplate !== undefined
      && parsed.kickoffPromptTemplate !== null
      && typeof parsed.kickoffPromptTemplate !== 'string'
    ) {
      return makeErr(path, 'invalid_field', {
        field: 'kickoffPromptTemplate',
        got: parsed.kickoffPromptTemplate,
        hint: 'kickoffPromptTemplate must be a string or null.',
      })
    }
    const rawTemplate = typeof parsed.kickoffPromptTemplate === 'string'
      ? parsed.kickoffPromptTemplate.replace(/\r\n?/g, '\n').trim()
      : ''
    if (Buffer.byteLength(rawTemplate, 'utf8') > MAX_KICKOFF_TEMPLATE_BYTES) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'kickoffPromptTemplate',
        got: Buffer.byteLength(rawTemplate, 'utf8'),
        hint: `kickoffPromptTemplate exceeds ${MAX_KICKOFF_TEMPLATE_BYTES} bytes.`,
      })
    }
    let generateModel = null
    if (parsed.generateModel !== undefined) {
      try {
        generateModel = normalizeGenerateModel(parsed.generateModel, { strict: true })
      } catch (error) {
        return makeErr(path, 'invalid_field', {
          field: 'generateModel',
          got: parsed.generateModel,
          hint: error?.message || 'generateModel must be { provider, model, reasoningEffort? } or null.',
        })
      }
    }
    if (parsed.generateSubtasks !== undefined && typeof parsed.generateSubtasks !== 'boolean') {
      return makeErr(path, 'invalid_field', {
        field: 'generateSubtasks',
        got: parsed.generateSubtasks,
        allowed: [true, false],
        hint: 'generateSubtasks must be a boolean.',
      })
    }
    if (parsed.snapshotPatchOnReview !== undefined && typeof parsed.snapshotPatchOnReview !== 'boolean') {
      return makeErr(path, 'invalid_field', {
        field: 'snapshotPatchOnReview',
        got: parsed.snapshotPatchOnReview,
        allowed: [true, false],
        hint: 'snapshotPatchOnReview must be a boolean.',
      })
    }
    const turnEndMove = normalizeTurnEndMove(parsed.turnEndMove, {
      legacyAutoReview: parsed.autoMoveToReviewOnTurnEnd === true,
    })
    const settings = {
      turnEndMove,
      autoMoveToReviewOnTurnEnd: turnEndMove === 'review',
      kickoffPromptTemplate: rawTemplate,
      generateModel,
      generateSubtasks: parsed.generateSubtasks === true,
      snapshotPatchOnReview: parsed.snapshotPatchOnReview === true,
    }
    return {
      ok: true,
      canonicalPath: path,
      normalizedText: serializeSettingsYaml(settings),
      meta: { kind: 'schema_settings', settings },
      receipt: settings,
    }
  }

  const validateTaskFields = (state, path, parsedDoc, { existing, info, cwd, sessionId }) => {
    const { data, body, fieldLines } = parsedDoc
    const now = Date.now()

    if (Buffer.byteLength(body, 'utf8') > MAX_DESC_BYTES) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'description',
        got: Buffer.byteLength(body, 'utf8'),
        hint: `Task Markdown specification exceeds ${MAX_DESC_BYTES} bytes.`,
      })
    }

    if (!existing) {
      if (data.uid !== undefined && data.uid !== null && String(data.uid).trim() !== '') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.uid ?? 2,
          field: 'uid',
          got: data.uid,
          hint: 'Omit uid in new-<slug>.md; host allocates an immutable tsk_... uid.',
        })
      }
      if (data.id !== undefined && data.id !== null && String(data.id).trim() !== '') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.id ?? 2,
          field: 'id',
          got: data.id,
          hint: 'Omit id in new-<slug>.md; host allocates the sequential <KEY>-<N> identifier.',
        })
      }
      if (data.rev !== undefined && data.rev !== null) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.rev ?? 2,
          field: 'rev',
          got: data.rev,
          hint: 'Omit rev in new-<slug>.md; host initializes rev: 1.',
        })
      }
    } else {
      if (data.uid !== undefined && data.uid !== null && String(data.uid).trim() !== existing.id) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.uid ?? 2,
          field: 'uid',
          got: data.uid,
          allowed: [existing.id],
          hint: `uid is immutable and must remain "${existing.id}".`,
        })
      }
      if (!Number.isInteger(data.rev) || data.rev !== existing.version) {
        return makeErr(path, 'rev_conflict', {
          line: fieldLines.rev ?? 2,
          field: 'rev',
          got: data.rev ?? null,
          currentRev: existing.version,
          allowed: [existing.version],
          hint: `Keep rev: ${existing.version} unchanged; host increments it on accept.`,
        })
      }
    }

    let project
    const rawProject = data.project ?? data.projectId
    if (rawProject !== undefined && rawProject !== null && String(rawProject).trim() !== '') {
      project = resolveProject(state, String(rawProject).trim())
      if (!project) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.project ?? fieldLines.projectId ?? 2,
          field: 'project',
          got: rawProject,
          allowed: state.projects.map(p => p.id),
          hint: `Unknown project "${rawProject}". Use one of the project IDs or keys from schema/projects.yaml.`,
        })
      }
    } else if (existing) {
      project = state.projects.find(p => p.id === existing.projectId) ?? state.projects[0]
    } else {
      project = resolveProject(state, null, cwd) ?? state.projects[0]
    }

    if (typeof data.title !== 'string' || !data.title.trim()) {
      return makeErr(path, 'missing_field', {
        line: fieldLines.title ?? 2,
        field: 'title',
        hint: 'Task frontmatter requires a non-empty title.',
      })
    }
    const title = data.title.trim()
    if (title.length > MAX_TITLE_LEN) {
      return makeErr(path, 'size_limit_exceeded', {
        line: fieldLines.title ?? 2,
        field: 'title',
        got: title.length,
        hint: `Task title must be <= ${MAX_TITLE_LEN} characters.`,
      })
    }

    const projectChanged = Boolean(existing && project.id !== existing.projectId)
    const allowedStages = stagesForProject(state, project.id)
    const rawStage = data.stage ?? data.statusId
    let stage
    if (rawStage !== undefined && rawStage !== null && String(rawStage).trim() !== '') {
      stage = resolveStage(state, project.id, String(rawStage).trim())
      if (!stage && projectChanged && String(rawStage).trim() === existing.statusId) {
        stage = mapStageToProject(state, existing.statusId, project.id)
      }
      if (!stage) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.stage ?? fieldLines.statusId ?? 2,
          field: 'stage',
          got: rawStage,
          allowed: allowedStages.map(s => s.id),
          hint: `${existing ? `Keep rev: ${existing.version} unchanged and set` : 'Set'} stage to one of the allowed stage IDs (${allowedStages.map(s => s.id).join(', ')}) or exact names (${allowedStages.map(s => s.name).join(', ')}).`,
        })
      }
    } else if (existing) {
      stage = projectChanged
        ? mapStageToProject(state, existing.statusId, project.id)
        : (state.stages.find(s => s.id === existing.statusId) ?? defaultStageForProject(state, project.id))
    } else {
      stage = defaultStageForProject(state, project.id)
    }

    const rawPriority = data.priority === undefined || data.priority === null
      ? (existing ? existing.priority : 'none')
      : data.priority
    if (typeof rawPriority !== 'string' || !PRIORITIES.includes(rawPriority)) {
      return makeErr(path, 'invalid_field', {
        line: fieldLines.priority ?? 2,
        field: 'priority',
        got: rawPriority,
        allowed: ['urgent', 'high', 'medium', 'low', 'none'],
        hint: 'priority must be one of urgent, high, medium, low, none.',
      })
    }

    let position = existing ? existing.position : 0
    const explicitPosition = data.position !== undefined && data.position !== null
    if (explicitPosition) {
      if (typeof data.position !== 'number' || !Number.isFinite(data.position)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.position ?? 2,
          field: 'position',
          got: data.position,
          hint: 'position must be a finite number.',
        })
      }
      position = data.position
    }

    const availableLabels = labelsForProject(state, project.id)
    let labelIds = existing ? existing.labelIds.filter(id => availableLabels.some(l => l.id === id)) : []
    const rawLabels = data.labels ?? data.labelIds
    if (rawLabels !== undefined && rawLabels !== null) {
      if (!Array.isArray(rawLabels)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.labels ?? fieldLines.labelIds ?? 2,
          field: 'labels',
          got: typeof rawLabels,
          hint: 'labels must be an array of label IDs or names.',
        })
      }
      labelIds = []
      for (const rawLbl of rawLabels) {
        const token = typeof rawLbl === 'string' ? rawLbl.trim() : ''
        if (!token) continue
        const hit = availableLabels.find(l => l.id === token) ?? availableLabels.find(l => asciiLower(l.name) === asciiLower(token))
        if (!hit) {
          return makeErr(path, 'invalid_field', {
            line: fieldLines.labels ?? fieldLines.labelIds ?? 2,
            field: 'labels',
            got: token,
            allowed: availableLabels.map(l => l.id),
            hint: `Label "${token}" does not exist in project scope. Define new labels in schema/labels.yaml first.`,
          })
        }
        if (!labelIds.includes(hit.id)) labelIds.push(hit.id)
      }
    }

    let parentTaskId = existing ? existing.parentTaskId : null
    const rawParent = data.parent !== undefined ? data.parent : data.parentTaskId
    if (rawParent !== undefined) {
      if (rawParent === null || rawParent === '') {
        parentTaskId = null
      } else {
        const targetParent = resolveTask(state, String(rawParent).trim())
        if (!targetParent) {
          return makeErr(path, 'invalid_field', {
            line: fieldLines.parent ?? fieldLines.parentTaskId ?? 2,
            field: 'parent',
            got: rawParent,
            hint: `Parent task "${rawParent}" not found.`,
          })
        }
        if (existing && targetParent.id === existing.id) {
          return makeErr(path, 'invalid_field', {
            line: fieldLines.parent ?? fieldLines.parentTaskId ?? 2,
            field: 'parent',
            got: rawParent,
            hint: 'A task cannot be its own parent.',
          })
        }
        if (targetParent.projectId !== project.id) {
          return makeErr(path, 'invalid_field', {
            line: fieldLines.parent ?? fieldLines.parentTaskId ?? 2,
            field: 'parent',
            got: rawParent,
            hint: 'Parent task must belong to the same project.',
          })
        }
        if (existing) {
          const tasksById = new Map(state.tasks.map(t => [t.id, t]))
          if (wouldCycleParent(tasksById, targetParent.id, existing.id)) {
            return makeErr(path, 'invalid_field', {
              line: fieldLines.parent ?? fieldLines.parentTaskId ?? 2,
              field: 'parent',
              got: rawParent,
              hint: 'Cannot nest a task inside its own descendant.',
            })
          }
        }
        parentTaskId = targetParent.id
      }
    } else if (projectChanged && parentTaskId) {
      const curParent = state.tasks.find(t => t.id === parentTaskId)
      if (!curParent || curParent.projectId !== project.id) parentTaskId = null
    }

    let dependsOn = existing && Array.isArray(existing.dependsOn) ? [...existing.dependsOn] : []
    if (data.dependsOn !== undefined) {
      if (data.dependsOn === null) {
        dependsOn = []
      } else if (!Array.isArray(data.dependsOn)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.dependsOn ?? 2,
          field: 'dependsOn',
          got: typeof data.dependsOn,
          hint: 'dependsOn must be an array of task UIDs (tsk_...) or readable identifiers (e.g. PROJ-10).',
        })
      } else {
        const nextDeps = []
        for (const rawDep of data.dependsOn) {
          if (typeof rawDep !== 'string' || !rawDep.trim()) {
            return makeErr(path, 'invalid_field', {
              line: fieldLines.dependsOn ?? 2,
              field: 'dependsOn',
              got: rawDep,
              hint: 'Each dependsOn entry must be a non-empty task UID or identifier.',
            })
          }
          const token = rawDep.trim()
          const targetDep = resolveTask(state, token)
          if (!targetDep) {
            return makeErr(path, 'dependency_not_found', {
              line: fieldLines.dependsOn ?? 2,
              field: 'dependsOn',
              got: token,
              hint: `Dependency task "${token}" not found.`,
            })
          }
          if (existing && targetDep.id === existing.id) {
            return makeErr(path, 'self_dependency', {
              line: fieldLines.dependsOn ?? 2,
              field: 'dependsOn',
              got: token,
              hint: 'A task cannot depend on itself.',
            })
          }
          if (!nextDeps.includes(targetDep.id)) nextDeps.push(targetDep.id)
          if (nextDeps.length > MAX_DEPENDS_ON_PER_TASK) {
            return makeErr(path, 'size_limit_exceeded', {
              line: fieldLines.dependsOn ?? 2,
              field: 'dependsOn',
              got: nextDeps.length,
              hint: `At most ${MAX_DEPENDS_ON_PER_TASK} dependencies allowed per task.`,
            })
          }
        }
        if (existing && nextDeps.length > 0) {
          const cycleIds = detectDependencyCycle(state.tasks, existing.id, nextDeps)
          if (cycleIds) {
            const tasksById = new Map(state.tasks.map(t => [t.id, t]))
            const cycle = cycleIds.map(id => {
              const hit = tasksById.get(id)
              return hit ? taskIdentifier(state, hit) : id
            })
            return makeErr(path, 'dependency_cycle', {
              line: fieldLines.dependsOn ?? 2,
              field: 'dependsOn',
              got: data.dependsOn,
              cycle,
              cycleIds,
              hint: `Dependency cycle detected: ${cycle.join(' -> ')}.`,
            })
          }
        }
        dependsOn = nextDeps
      }
    }

    let routineId = existing && existing.routineId && resolveRoutine(state, existing.routineId)
      ? existing.routineId
      : null
    if (data.routineId !== undefined) {
      if (data.routineId === null || data.routineId === '') {
        routineId = null
      } else if (typeof data.routineId !== 'string') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.routineId ?? 2,
          field: 'routineId',
          got: data.routineId,
          hint: 'routineId must be a valid routine id string or null.',
        })
      } else {
        const hit = resolveRoutine(state, data.routineId.trim())
        routineId = hit ? hit.id : null
      }
    }

    let dueAt = existing ? existing.dueAt : null
    if (data.dueAt !== undefined) {
      if (data.dueAt === null || data.dueAt === '') {
        dueAt = null
      } else if (typeof data.dueAt !== 'string' || !ISO_DATE_RE.test(data.dueAt.trim())) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.dueAt ?? 2,
          field: 'dueAt',
          got: data.dueAt,
          hint: 'dueAt must use YYYY-MM-DD format or be omitted/null.',
        })
      } else {
        dueAt = data.dueAt.trim()
      }
    }

    let sessionIds = existing ? [...existing.sessionIds] : []
    if (data.sessionIds !== undefined) {
      if (data.sessionIds === null) {
        sessionIds = []
      } else if (!Array.isArray(data.sessionIds)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.sessionIds ?? 2,
          field: 'sessionIds',
          got: typeof data.sessionIds,
          hint: 'sessionIds must be an array of session IDs.',
        })
      } else {
        sessionIds = [...new Set(data.sessionIds.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim()))].slice(0, MAX_SESSIONS_PER_TASK)
      }
    }
    let primarySessionId = existing ? existing.primarySessionId : null
    if (data.primarySessionId !== undefined) {
      if (data.primarySessionId === null || data.primarySessionId === '') {
        primarySessionId = null
      } else if (typeof data.primarySessionId !== 'string') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.primarySessionId ?? 2,
          field: 'primarySessionId',
          got: typeof data.primarySessionId,
          hint: 'primarySessionId must be a session ID string or null.',
        })
      } else {
        primarySessionId = data.primarySessionId.trim()
      }
    }
    if (primarySessionId && !sessionIds.includes(primarySessionId)) {
      sessionIds = [primarySessionId, ...sessionIds].slice(0, MAX_SESSIONS_PER_TASK)
    } else if (!primarySessionId && sessionIds.length > 0) {
      primarySessionId = sessionIds[0]
    }

    const linksValidation = data.links !== undefined
      ? validateLinks(data.links, path, fieldLines.links ?? 2, project.cwd)
      : { ok: true, links: existing ? existing.links : [] }
    if (!linksValidation.ok) return linksValidation

    const evidencesValidation = data.evidences !== undefined
      ? validateEvidences(data.evidences, path, fieldLines.evidences ?? 2)
      : { ok: true, evidences: existing ? (existing.evidences ?? []) : [] }
    if (!evidencesValidation.ok) return evidencesValidation

    let nextSpecRev = 1
    let nextPublishedSpecRev = 1
    let syncBoundSessionId = null
    if (!existing) {
      if (data.publishedSpecRev !== undefined && data.publishedSpecRev !== null && data.publishedSpecRev !== 1) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.publishedSpecRev ?? 2,
          field: 'publishedSpecRev',
          got: data.publishedSpecRev,
          allowed: [1],
          hint: 'publishedSpecRev is managed by the host and cannot be modified directly.',
        })
      }
    } else {
      const curSpecRev = Number.isInteger(existing.specRev) && existing.specRev >= 1 ? existing.specRev : 1
      const curPublishedSpecRev = Number.isInteger(existing.publishedSpecRev) && existing.publishedSpecRev >= 1
        ? Math.min(curSpecRev, existing.publishedSpecRev)
        : 1
      if (data.publishedSpecRev !== undefined && data.publishedSpecRev !== null && data.publishedSpecRev !== curPublishedSpecRev) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.publishedSpecRev ?? 2,
          field: 'publishedSpecRev',
          got: data.publishedSpecRev,
          allowed: [curPublishedSpecRev],
          hint: 'publishedSpecRev is human-published and cannot be modified directly.',
        })
      }
      const nextSpec = resolveNextSpecRevisions(state, existing, {
        title,
        description: body,
        actorSessionId: sessionId ?? null,
      })
      nextSpecRev = nextSpec.specRev
      nextPublishedSpecRev = nextSpec.publishedSpecRev
      syncBoundSessionId = nextSpec.syncBoundSessionId
    }

    const prevStageCategory = existing ? state.stages.find(s => s.id === existing.statusId)?.category : null
    const wasClosed = existing ? isClosedCategory(prevStageCategory) : false
    const nowClosed = isClosedCategory(stage.category)
    const movingToCompleted = stage.category === 'completed' && prevStageCategory !== 'completed'

    if (existing && movingToCompleted && sessionId) {
      const staleInfo = getSessionStaleStatus(state, sessionId)
      if (staleInfo && staleInfo.taskId === existing.id && staleInfo.stale && staleInfo.staleGate === 'block') {
        return makeErr(path, 'stale_spec', {
          line: fieldLines.stage ?? 2,
          field: 'stage',
          boundSpecRev: staleInfo.boundSpecRev,
          publishedSpecRev: staleInfo.publishedSpecRev,
          hint: 'Bound task spec changed. Read the latest task file and ack before completing.',
        })
      }
    }

    if (movingToCompleted) {
      const missing = missingRequiredEvidences(state, { projectId: project.id, evidences: evidencesValidation.evidences })
      if (missing.length > 0) {
        return makeErr(path, 'missing_evidences', {
          line: fieldLines.stage ?? 2,
          field: 'evidences',
          missing,
          required: project.requiredEvidences ?? [],
          hint: 'Add required verification evidences in frontmatter evidences[] before moving task to Done.',
        })
      }
    }

    if (!existing && !nowClosed && countActiveTasks(state) >= MAX_ACTIVE_TASKS) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'tasks',
        hint: `At most ${MAX_ACTIVE_TASKS} active tasks allowed.`,
      })
    }

    const createdAt = existing
      ? existing.createdAt
      : (Number.isFinite(data.createdAt) ? Math.trunc(data.createdAt) : now)
    const completedAt = nowClosed
      ? (wasClosed ? (existing?.completedAt ?? now) : (Number.isFinite(data.completedAt) ? Math.trunc(data.completedAt) : now))
      : null

    let uid
    let number
    let nextVersion
    let oldIdentifier = null
    if (!existing) {
      uid = allocateTaskUid(state)
      number = allocateNumber(state, project.id)
      nextVersion = 1
    } else {
      uid = existing.id
      nextVersion = existing.version + 1
      if (projectChanged) {
        oldIdentifier = taskIdentifier(state, existing)
        number = allocateNumber(state, project.id)
      } else {
        number = existing.number
      }
    }

    const nextTask = {
      id: uid,
      projectId: project.id,
      number,
      title,
      description: body,
      statusId: stage.id,
      priority: rawPriority,
      position,
      labelIds,
      parentTaskId,
      dependsOn,
      routineId,
      dueAt,
      primarySessionId,
      sessionIds,
      sessionTitles: sessionTitleSnapshots(sessionIds, existing?.sessionTitles),
      links: linksValidation.links,
      evidences: evidencesValidation.evidences,
      notes: existing ? existing.notes : [],
      specRev: nextSpecRev,
      publishedSpecRev: nextPublishedSpecRev,
      ...(nextPublishedSpecRev === nextSpecRev
        ? { publishedTitle: title, publishedDescription: body }
        : existing && (typeof existing.publishedTitle === 'string' || typeof existing.publishedDescription === 'string')
          ? {
              ...(typeof existing.publishedTitle === 'string' ? { publishedTitle: existing.publishedTitle } : {}),
              ...(typeof existing.publishedDescription === 'string' ? { publishedDescription: existing.publishedDescription } : {}),
            }
          : existing && existing.publishedSpecRev === existing.specRev
            ? { publishedTitle: existing.title, publishedDescription: existing.description }
            : {}),
      version: nextVersion,
      createdAt,
      updatedAt: now,
      completedAt,
    }

    const identifier = `${project.key}-${number}`
    const targetPath = join(canonicalSubdir('tasks'), `${identifier}.md`)
    const previewState = { ...state, projects: state.projects }
    const normalizedText = serializeTaskMd(previewState, nextTask)

    return {
      ok: true,
      canonicalPath: targetPath,
      normalizedText,
      meta: {
        kind: existing ? 'update_task' : 'create_task',
        task: nextTask,
        baseRev: existing ? existing.version : null,
        identifier,
        projectId: project.id,
        number,
        projectChanged,
        oldIdentifier,
        explicitPosition,
        draftName: info.draftName ?? null,
        sessionId: sessionId ?? null,
        syncBoundSessionId,
      },
      receipt: {
        ...receiptDetails(state, 'task', nextTask, existing),
        id: identifier,
        uid,
        rev: nextVersion,
        ...(oldIdentifier && oldIdentifier !== identifier ? { renamedFrom: oldIdentifier } : {}),
      },
    }
  }

  const validateRoutineFields = (state, path, parsedDoc, { existing, routineId }) => {
    const { data, body, fieldLines } = parsedDoc
    const now = Date.now()

    if (Buffer.byteLength(body, 'utf8') > MAX_DESC_BYTES) {
      return makeErr(path, 'size_limit_exceeded', {
        field: 'description',
        got: Buffer.byteLength(body, 'utf8'),
        hint: `Routine Markdown description exceeds ${MAX_DESC_BYTES} bytes.`,
      })
    }

    if (!existing) {
      if ((state.routines ?? []).length >= MAX_ROUTINES) {
        return makeErr(path, 'size_limit_exceeded', {
          field: 'routines',
          hint: `At most ${MAX_ROUTINES} routines allowed.`,
        })
      }
      if (data.id !== undefined && data.id !== null && String(data.id).trim() !== '' && String(data.id).trim() !== routineId) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.id ?? 2,
          field: 'id',
          got: data.id,
          allowed: [routineId],
          hint: `Routine frontmatter id must match filename "${routineId}".`,
        })
      }
      if (data.rev !== undefined && data.rev !== null && data.rev !== 1) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.rev ?? 2,
          field: 'rev',
          got: data.rev,
          allowed: [1],
          hint: 'Omit rev (or set rev: 1) when creating a new routine.',
        })
      }
    } else {
      if (data.id !== undefined && data.id !== null && String(data.id).trim() !== existing.id) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.id ?? 2,
          field: 'id',
          got: data.id,
          allowed: [existing.id],
          hint: `id is immutable and must remain "${existing.id}".`,
        })
      }
      if (!Number.isInteger(data.rev) || data.rev !== existing.version) {
        return makeErr(path, 'rev_conflict', {
          line: fieldLines.rev ?? 2,
          field: 'rev',
          got: data.rev ?? null,
          currentRev: existing.version,
          allowed: [existing.version],
          hint: `Keep rev: ${existing.version} unchanged; host increments it on accept.`,
        })
      }
    }

    if (typeof data.title !== 'string' || !data.title.trim()) {
      return makeErr(path, 'missing_field', {
        line: fieldLines.title ?? 2,
        field: 'title',
        hint: 'Routine frontmatter requires a non-empty title.',
      })
    }
    const title = data.title.trim()
    if (title.length > MAX_TITLE_LEN) {
      return makeErr(path, 'size_limit_exceeded', {
        line: fieldLines.title ?? 2,
        field: 'title',
        got: title.length,
        hint: `Routine title must be <= ${MAX_TITLE_LEN} characters.`,
      })
    }

    let projectId = null
    const rawProject = data.project !== undefined ? data.project : data.projectId
    if (rawProject !== undefined && rawProject !== null && String(rawProject).trim() !== '') {
      const proj = resolveProject(state, String(rawProject).trim())
      if (!proj) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.project ?? fieldLines.projectId ?? 2,
          field: 'project',
          got: rawProject,
          allowed: [null, ...state.projects.map(p => p.id)],
          hint: `Unknown project "${rawProject}". Use a project ID/key from schema/projects.yaml or omit/null for Global.`,
        })
      }
      projectId = proj.id
    }

    const rawPriority = data.priority === undefined || data.priority === null ? 'none' : data.priority
    if (typeof rawPriority !== 'string' || !PRIORITIES.includes(rawPriority)) {
      return makeErr(path, 'invalid_field', {
        line: fieldLines.priority ?? 2,
        field: 'priority',
        got: rawPriority,
        allowed: ['urgent', 'high', 'medium', 'low', 'none'],
        hint: 'priority must be one of urgent, high, medium, low, none.',
      })
    }

    const availableLabels = labelsForProject(state, projectId)
    const labelIds = []
    const rawLabels = data.labels !== undefined ? data.labels : data.labelIds
    if (rawLabels !== undefined && rawLabels !== null) {
      if (!Array.isArray(rawLabels)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.labels ?? fieldLines.labelIds ?? 2,
          field: 'labels',
          got: typeof rawLabels,
          hint: 'labels must be an array of label IDs or names.',
        })
      }
      for (const rawLbl of rawLabels) {
        const token = typeof rawLbl === 'string' ? rawLbl.trim() : ''
        if (!token) continue
        const hit = availableLabels.find(l => l.id === token)
          ?? availableLabels.find(l => asciiLower(l.name) === asciiLower(token))
        if (!hit) {
          return makeErr(path, 'invalid_field', {
            line: fieldLines.labels ?? fieldLines.labelIds ?? 2,
            field: 'labels',
            got: token,
            allowed: availableLabels.map(l => l.id),
            hint: projectId
              ? `Label "${token}" does not exist in project scope. Define new labels in schema/labels.yaml first.`
              : `Label "${token}" is not a global label. Global routines can only use global labels.`,
          })
        }
        if (!labelIds.includes(hit.id)) labelIds.push(hit.id)
      }
    }

    let cadenceDays = null
    if (data.cadenceDays !== undefined && data.cadenceDays !== null && data.cadenceDays !== '') {
      try {
        cadenceDays = normalizeCadenceDays(data.cadenceDays, { strict: true })
      } catch {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.cadenceDays ?? 2,
          field: 'cadenceDays',
          got: data.cadenceDays,
          hint: `cadenceDays must be an integer between 1 and ${MAX_CADENCE_DAYS} or null.`,
        })
      }
    }

    let useWorktree = false
    if (data.useWorktree !== undefined && data.useWorktree !== null) {
      if (typeof data.useWorktree !== 'boolean') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.useWorktree ?? 2,
          field: 'useWorktree',
          got: data.useWorktree,
          allowed: [true, false],
          hint: 'useWorktree must be a boolean.',
        })
      }
      useWorktree = data.useWorktree
    }

    let modelSelection = null
    if (data.modelSelection !== undefined && data.modelSelection !== null && data.modelSelection !== '') {
      try {
        modelSelection = normalizeRoutineModel(data.modelSelection, { strict: true })
      } catch (error) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.modelSelection ?? 2,
          field: 'modelSelection',
          got: data.modelSelection,
          hint: error?.message || 'modelSelection must be { provider, model, reasoningEffort? } or null.',
        })
      }
    }

    let pinned = false
    if (data.pinned !== undefined && data.pinned !== null) {
      if (typeof data.pinned !== 'boolean') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.pinned ?? 2,
          field: 'pinned',
          got: data.pinned,
          allowed: [true, false],
          hint: 'pinned must be a boolean.',
        })
      }
      pinned = data.pinned
    }

    let position = existing ? existing.position : 0
    const explicitPosition = data.position !== undefined && data.position !== null
    if (explicitPosition) {
      if (typeof data.position !== 'number' || !Number.isFinite(data.position)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.position ?? 2,
          field: 'position',
          got: data.position,
          hint: 'position must be a finite number.',
        })
      }
      position = data.position
    }

    let runCount = existing ? existing.runCount : 0
    if (data.runCount !== undefined && data.runCount !== null) {
      if (!Number.isInteger(data.runCount) || data.runCount < 0) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.runCount ?? 2,
          field: 'runCount',
          got: data.runCount,
          hint: 'runCount must be a non-negative integer.',
        })
      }
      runCount = data.runCount
    }

    let lastRunAt = existing ? existing.lastRunAt : null
    if (data.lastRunAt !== undefined) {
      if (data.lastRunAt === null || data.lastRunAt === '') {
        lastRunAt = null
      } else if (typeof data.lastRunAt !== 'number' || !Number.isFinite(data.lastRunAt)) {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.lastRunAt ?? 2,
          field: 'lastRunAt',
          got: data.lastRunAt,
          hint: 'lastRunAt must be a finite timestamp number or null.',
        })
      } else {
        lastRunAt = Math.trunc(data.lastRunAt)
      }
    }

    let lastTaskId = existing ? existing.lastTaskId : null
    if (data.lastTaskId !== undefined) {
      if (data.lastTaskId === null || data.lastTaskId === '') {
        lastTaskId = null
      } else if (typeof data.lastTaskId !== 'string') {
        return makeErr(path, 'invalid_field', {
          line: fieldLines.lastTaskId ?? 2,
          field: 'lastTaskId',
          got: data.lastTaskId,
          hint: 'lastTaskId must be a valid task id string or null.',
        })
      } else {
        const hitTask = resolveTask(state, data.lastTaskId.trim())
        lastTaskId = hitTask ? hitTask.id : null
      }
    }

    const createdAt = existing
      ? existing.createdAt
      : (Number.isFinite(data.createdAt) ? Math.trunc(data.createdAt) : now)
    const nextVersion = existing ? existing.version + 1 : 1
    const nextRoutine = {
      id: existing ? existing.id : routineId,
      title,
      description: body,
      projectId,
      priority: rawPriority,
      labelIds,
      cadenceDays,
      useWorktree,
      modelSelection,
      pinned,
      position,
      runCount,
      lastRunAt,
      lastTaskId,
      version: nextVersion,
      createdAt,
      updatedAt: now,
    }
    const targetPath = join(canonicalSubdir('routines'), `${nextRoutine.id}.md`)
    const normalizedText = serializeRoutineMd(state, nextRoutine)
    return {
      ok: true,
      canonicalPath: targetPath,
      normalizedText,
      meta: {
        kind: 'routine',
        isNew: !existing,
        baseRev: existing ? existing.version : null,
        routine: nextRoutine,
        explicitPosition,
      },
      receipt: {
        ...receiptDetails(state, 'routine', nextRoutine, existing),
        id: nextRoutine.id,
        rev: nextVersion,
      },
    }
  }

  const validateNotesFile = (state, path, identifier, rawText) => {
    const existing = resolveTask(state, identifier)
    if (!existing) {
      return makeErr(path, 'invalid_id', {
        field: 'id',
        got: identifier,
        hint: `Task "${identifier}" does not exist. Create the task first via tasks/new-<slug>.md.`,
      })
    }
    const clean = String(rawText ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    const rawLines = clean.split('\n')
    const notes = []
    const seenIds = new Set()
    const now = Date.now()
    for (let i = 0; i < rawLines.length; i += 1) {
      const trimmed = rawLines[i].trim()
      if (!trimmed) continue
      let item
      try {
        item = JSON.parse(trimmed)
      } catch (error) {
        return makeErr(path, 'invalid_jsonl_line', {
          line: i + 1,
          hint: `Invalid JSON on line ${i + 1}: ${error?.message ?? 'parse error'}`,
        })
      }
      if (!isRecord(item)) {
        return makeErr(path, 'invalid_jsonl_line', {
          line: i + 1,
          hint: `Line ${i + 1} must be a JSON object.`,
        })
      }
      const id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : makeId('nte', seenIds)
      if (!SAFE_ENTITY_ID_RE.test(id)) {
        return makeErr(path, 'invalid_id', {
          line: i + 1,
          field: 'id',
          got: id,
          hint: 'Note id must match ^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$.',
        })
      }
      if (seenIds.has(id)) {
        return makeErr(path, 'invalid_jsonl_line', {
          line: i + 1,
          field: 'id',
          got: id,
          hint: `Duplicate note id "${id}" on line ${i + 1}.`,
        })
      }
      if (typeof item.body !== 'string' || !item.body.trim()) {
        return makeErr(path, 'missing_field', {
          line: i + 1,
          field: 'body',
          hint: `Line ${i + 1} requires a non-empty string body.`,
        })
      }
      const body = item.body.trim()
      if (Buffer.byteLength(body, 'utf8') > MAX_NOTE_BYTES) {
        return makeErr(path, 'size_limit_exceeded', {
          line: i + 1,
          field: 'body',
          got: Buffer.byteLength(body, 'utf8'),
          hint: `Note body on line ${i + 1} exceeds ${MAX_NOTE_BYTES} bytes.`,
        })
      }
      const author = item.author === undefined || item.author === null ? 'agent' : item.author
      if (author !== 'agent' && author !== 'user') {
        return makeErr(path, 'invalid_field', {
          line: i + 1,
          field: 'author',
          got: author,
          allowed: ['agent', 'user'],
          hint: 'Note author must be "agent" or "user".',
        })
      }
      const ts = Number.isFinite(item.ts)
        ? Math.trunc(item.ts)
        : (Number.isFinite(item.createdAt) ? Math.trunc(item.createdAt) : now)
      const sessionId = typeof item.sessionId === 'string' && item.sessionId.trim() ? item.sessionId.trim().slice(0, 160) : null
      seenIds.add(id)
      notes.push({ id, author, sessionId, body, createdAt: ts })
      if (notes.length > MAX_NOTES_PER_TASK) {
        return makeErr(path, 'size_limit_exceeded', {
          line: i + 1,
          field: 'notes',
          got: notes.length,
          hint: `At most ${MAX_NOTES_PER_TASK} notes allowed per task.`,
        })
      }
    }
    return {
      ok: true,
      canonicalPath: path,
      normalizedText: serializeNotesJsonl(notes),
      meta: { kind: 'update_notes', taskId: existing.id, identifier, notes, baseNotes: sha256(serializeNotesJsonl(existing.notes)) },
      receipt: { ...receiptDetails(state, 'notes', existing), id: identifier, uid: existing.id, noteCount: notes.length },
    }
  }

  const validateSessionFile = (state, path, safeSessionId, rawText) => {
    let parsed
    try {
      parsed = JSON.parse(String(rawText ?? ''))
    } catch (error) {
      return makeErr(path, 'invalid_yaml', {
        line: 1,
        hint: `Invalid JSON in session binding file: ${error?.message ?? 'parse error'}`,
      })
    }
    if (!isRecord(parsed)) {
      return makeErr(path, 'invalid_field', {
        hint: 'Session binding must be a JSON object: { "activeTaskId": "tsk_..." | null, "updatedAt": number }.',
      })
    }
    const logicalSessionId = typeof parsed.sessionId === 'string' && parsed.sessionId.trim()
      ? parsed.sessionId.trim().slice(0, 200)
      : safeSessionId
    let activeTaskId = null
    let resolvedTask = null
    if (parsed.activeTaskId !== undefined && parsed.activeTaskId !== null && parsed.activeTaskId !== '') {
      const resolved = resolveTask(state, String(parsed.activeTaskId).trim())
      if (!resolved) {
        return makeErr(path, 'invalid_field', {
          field: 'activeTaskId',
          got: parsed.activeTaskId,
          allowed: state.tasks.slice(0, 50).map(t => t.id),
          hint: `Task "${parsed.activeTaskId}" not found. Pass a valid task uid, identifier, or null.`,
        })
      }
      activeTaskId = resolved.id
      resolvedTask = resolved
    }
    const prevLink = state.sessionLinks?.[logicalSessionId] ?? null
    const published = resolvedTask
      ? (Number.isInteger(resolvedTask.publishedSpecRev) && resolvedTask.publishedSpecRev >= 1 ? resolvedTask.publishedSpecRev : 1)
      : 1
    let boundSpecRev = null
    let warnEmitted = false
    if (activeTaskId) {
      if (Number.isInteger(parsed.boundSpecRev) && parsed.boundSpecRev >= 1) {
        boundSpecRev = Math.min(published, parsed.boundSpecRev)
      } else if (prevLink && prevLink.activeTaskId === activeTaskId && Number.isInteger(prevLink.boundSpecRev) && prevLink.boundSpecRev >= 1) {
        boundSpecRev = prevLink.boundSpecRev
      } else {
        boundSpecRev = published
      }
      if (typeof parsed.warnEmitted === 'boolean') {
        warnEmitted = parsed.warnEmitted
      } else if (prevLink && prevLink.activeTaskId === activeTaskId) {
        warnEmitted = prevLink.warnEmitted === true
      }
    }
    const updatedAt = Number.isFinite(parsed.updatedAt) ? Math.trunc(parsed.updatedAt) : Date.now()
    return {
      ok: true,
      canonicalPath: path,
      normalizedText: serializeSessionJson(logicalSessionId, { activeTaskId, boundSpecRev, warnEmitted, updatedAt }),
      meta: { kind: 'session', sessionId: logicalSessionId, safeSessionId, activeTaskId, boundSpecRev, warnEmitted, updatedAt },
      receipt: { sessionId: logicalSessionId, activeTaskId, boundSpecRev, warnEmitted },
    }
  }

  const serializeHostText = (state, info) => {
    if (!state || !info) return null
    if (info.kind === 'schema_projects') return serializeProjectsYaml(state.projects)
    if (info.kind === 'schema_stages') return serializeStagesYaml(state.stages)
    if (info.kind === 'schema_labels') return serializeLabelsYaml(state.labels)
    if (info.kind === 'schema_settings') return serializeSettingsYaml(state.settings)
    if (info.kind === 'update_task') {
      const existing = resolveTask(state, info.identifier)
      return existing ? serializeTaskMd(state, existing) : null
    }
    if (info.kind === 'update_notes') {
      const existing = resolveTask(state, info.identifier)
      return existing ? serializeNotesJsonl(existing.notes) : null
    }
    if (info.kind === 'routine') {
      const existing = resolveRoutine(state, info.routineId)
      return existing ? serializeRoutineMd(state, existing) : null
    }
    if (info.kind === 'session') {
      const matchedSid = Object.keys(state.sessionLinks ?? {}).find(sid => safePathSegment(sid) === info.safeSessionId)
      return matchedSid ? serializeSessionJson(matchedSid, state.sessionLinks[matchedSid]) : null
    }
    return null
  }

  const validateClassifiedWithState = (info, state, input) => {
    const afterText = typeof input?.afterText === 'string' ? input.afterText : ''

    const finish = res => {
      if (res?.ok && res.canonicalPath && typeof res.normalizedText === 'string') {
        echoSuppressor.record(res.canonicalPath, res.normalizedText)
      }
      return res
    }

    if (info.kind === 'schema_projects') return finish(validateProjectsFile(state, info.canonicalTarget, afterText))
    if (info.kind === 'schema_stages') return finish(validateStagesFile(state, info.canonicalTarget, afterText))
    if (info.kind === 'schema_labels') return finish(validateLabelsFile(state, info.canonicalTarget, afterText))
    if (info.kind === 'schema_settings') return finish(validateSettingsFile(info.canonicalTarget, afterText))
    if (info.kind === 'update_notes') return finish(validateNotesFile(state, info.canonicalTarget, info.identifier, afterText))
    if (info.kind === 'session') return finish(validateSessionFile(state, info.canonicalTarget, info.safeSessionId, afterText))

    const parsedDoc = parseFrontmatterDoc(afterText)
    if (!parsedDoc.ok) {
      return makeErr(info.canonicalTarget, parsedDoc.error.code, parsedDoc.error)
    }

    if (info.kind === 'create_task') {
      return finish(validateTaskFields(state, info.canonicalTarget, parsedDoc, {
        existing: null,
        info,
        cwd: input?.cwd,
        sessionId: input?.sessionId,
      }))
    }

    if (info.kind === 'update_task') {
      const uidRef = typeof parsedDoc.data.uid === 'string' && parsedDoc.data.uid.trim() ? parsedDoc.data.uid.trim() : null
      const byIdent = resolveTask(state, info.identifier)
      const byUid = uidRef ? state.tasks.find(t => t.id === uidRef) ?? null : null
      const existing = byIdent ?? byUid
      if (!existing) {
        return makeErr(info.canonicalTarget, 'invalid_id', {
          field: 'id',
          got: info.identifier,
          hint: `Task "${info.identifier}" does not exist. Create new tasks via tasks/new-<slug>.md so the host can allocate the next sequential number.`,
        })
      }
      if (byIdent && byUid && byIdent.id !== byUid.id) {
        return makeErr(info.canonicalTarget, 'invalid_field', {
          line: parsedDoc.fieldLines.uid ?? 2,
          field: 'uid',
          got: uidRef,
          allowed: [byIdent.id],
          hint: `uid "${uidRef}" does not match task "${info.identifier}" (${byIdent.id}).`,
        })
      }
      if (typeof input?.beforeText === 'string' && input.beforeText.trim()) {
        const beforeDoc = parseFrontmatterDoc(input.beforeText)
        if (beforeDoc.ok && Number.isInteger(beforeDoc.data.rev) && beforeDoc.data.rev !== existing.version) {
          return makeErr(info.canonicalTarget, 'rev_conflict', {
            line: parsedDoc.fieldLines.rev ?? 2,
            field: 'rev',
            got: beforeDoc.data.rev,
            currentRev: existing.version,
            allowed: [existing.version],
            hint: `Stale file revision (${beforeDoc.data.rev} vs current ${existing.version}). Re-read the task file before editing.`,
          })
        }
      }
      return finish(validateTaskFields(state, info.canonicalTarget, parsedDoc, {
        existing,
        info,
        cwd: input?.cwd,
        sessionId: input?.sessionId,
      }))
    }

    if (info.kind === 'routine') {
      const existing = resolveRoutine(state, info.routineId)
      if (existing && typeof input?.beforeText === 'string' && input.beforeText.trim()) {
        const beforeDoc = parseFrontmatterDoc(input.beforeText)
        if (beforeDoc.ok && Number.isInteger(beforeDoc.data.rev) && beforeDoc.data.rev !== existing.version) {
          return makeErr(info.canonicalTarget, 'rev_conflict', {
            line: parsedDoc.fieldLines.rev ?? 2,
            field: 'rev',
            got: beforeDoc.data.rev,
            currentRev: existing.version,
            allowed: [existing.version],
            hint: `Stale file revision (${beforeDoc.data.rev} vs current ${existing.version}). Re-read the routine file before editing.`,
          })
        }
      }
      return finish(validateRoutineFields(state, info.canonicalTarget, parsedDoc, {
        existing,
        routineId: info.routineId,
      }))
    }

    return makeErr(info.canonicalTarget, 'invalid_id', { hint: 'Unsupported path.' })
  }

  const validateWrite = async input => {
    if (disposed) {
      return makeErr(String(input?.canonicalPath || input?.path || ''), 'unavailable', {
        hint: 'task-board is unloading.',
      })
    }
    const info = await classifyPath(input?.canonicalPath || input?.path)
    if (info.kind === 'outside' || info.kind === 'cos_worker_note') return { ok: true }
    if (info.kind === 'read_only') {
      return makeErr(info.canonicalTarget, 'read_only_path', {
        hint: info.hint || 'This path is host-authoritative read-only and cannot be modified by an agent.',
      })
    }
    if (info.kind === 'invalid_path') {
      return makeErr(info.canonicalTarget, 'invalid_id', {
        hint: 'Unsupported path inside board mount. Read _SCHEMA.md for allowed paths (schema/*.yaml, tasks/<KEY>-<N>.md, tasks/new-<slug>.md, tasks/<KEY>-<N>.notes.jsonl, routines/<id>.md, sessions/<sessionId>.json).',
      })
    }

    if (info.kind === 'create_task' || info.kind === 'update_task') {
      let validation
      await mutateState(current => {
        validation = validateClassifiedWithState(info, current, input)
        return { state: current }
      })
      return validation
    }
    return validateClassifiedWithState(info, await readState(), input)
  }

  const diskPlan = (prev, next, pending = [], skipDiff = false) => {
    const plan = new Map()
    for (const path of pending) {
      const [dir, name, ...extra] = path.split('/')
      if (!name || extra.length || !(
        (dir === 'tasks' && (TASK_MD_RE.test(name) || TASK_NOTES_RE.test(name)))
        || (dir === 'sessions' && SESSION_JSON_RE.test(name) && !name.endsWith('.error.json'))
        || (dir === 'routines' && ROUTINE_MD_RE.test(name) && !name.endsWith('.conflict.md'))
        || (dir === 'schema' && ['projects.yaml', 'stages.yaml', 'labels.yaml', 'settings.yaml', 'assets.json'].includes(name))
      )) throw new Error('Invalid pending board path')
      plan.set(path, null)
    }
    const put = (path, changed, render) => {
      if ((!skipDiff && changed) || plan.has(path)) plan.set(path, render)
    }
    put('schema/projects.yaml', prev?.projects !== next.projects, () => serializeProjectsYaml(next.projects))
    put('schema/stages.yaml', prev?.stages !== next.stages, () => serializeStagesYaml(next.stages))
    put('schema/labels.yaml', prev?.labels !== next.labels, () => serializeLabelsYaml(next.labels))
    put('schema/settings.yaml', prev?.settings !== next.settings, () => serializeSettingsYaml(next.settings))
    put('schema/assets.json', prev?.assets !== next.assets, () => serializeAssetsJson(next.assets))

    const oldTasks = new Map((prev?.tasks ?? []).map(t => [t.id, t]))
    const active = new Set()
    for (const task of next.tasks) {
      const ident = taskIdentifier(next, task)
      if (active.has(ident)) throw new OpError(`Task number ${ident} is already taken`, 'rev_conflict', 409)
      active.add(ident)
      const old = oldTasks.get(task.id)
      const renamed = !old || taskIdentifier(prev, old) !== ident
      put(`tasks/${ident}.md`, renamed || !taskCoreEqual(old, task), () => serializeTaskMd(next, task))
      put(`tasks/${ident}.notes.jsonl`, renamed || (old.notes !== task.notes && JSON.stringify(old.notes) !== JSON.stringify(task.notes)),
        task.notes.length ? () => serializeNotesJsonl(task.notes) : null)
    }
    for (const task of oldTasks.values()) {
      const ident = taskIdentifier(prev, task)
      if (active.has(ident)) continue
      put(`tasks/${ident}.md`, true, null)
      put(`tasks/${ident}.notes.jsonl`, true, null)
    }

    const previousLinks = prev?.sessionLinks ?? {}
    const activeSessions = new Set()
    for (const [sid, link] of Object.entries(next.sessionLinks ?? {})) {
      const path = `sessions/${safePathSegment(sid)}.json`
      activeSessions.add(path)
      const old = previousLinks[sid]
      put(path, !old || old.activeTaskId !== link.activeTaskId || old.boundSpecRev !== link.boundSpecRev
        || old.warnEmitted !== link.warnEmitted || old.updatedAt !== link.updatedAt, () => serializeSessionJson(sid, link))
    }
    for (const sid of Object.keys(previousLinks)) {
      const path = `sessions/${safePathSegment(sid)}.json`
      if (!activeSessions.has(path)) put(path, true, null)
    }

    const oldRoutines = new Map((prev?.routines ?? []).map(r => [r.id, r]))
    for (const routine of next.routines ?? []) {
      put(`routines/${routine.id}.md`, !routineCoreEqual(oldRoutines.get(routine.id), routine), () => serializeRoutineMd(next, routine))
      oldRoutines.delete(routine.id)
    }
    for (const id of oldRoutines.keys()) put(`routines/${id}.md`, true, null)
    return plan
  }

  const applyDiskPlan = async plan => {
    for (const [path, render] of plan) {
      if (!render) continue
      if (disposed) throw new OpError('Task board is unloading', 'unloading', 503)
      await writeFileAtomic(join(canonicalRoot, path), render(), {
        readOnly: path === 'schema/assets.json',
        skipIfUnchanged: true,
        echoSuppressor,
      })
    }
    for (const [path, render] of plan) {
      if (render) continue
      if (disposed) throw new OpError('Task board is unloading', 'unloading', 503)
      const target = join(canonicalRoot, path)
      try {
        await unlink(target)
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
        continue
      }
      await clearErrorSidecar(target)
      if (path.endsWith('.md')) await unlink(conflictSidecarPathOf(target)).catch(() => {})
    }
  }

  const syncDiffToDisk = async (prev, next) => applyDiskPlan(diskPlan(prev, next))

  const persistState = async (domain, current, next, opts = {}) => {
    const pending = current.pendingDiskSync?.paths ?? []
    const paths = opts.notesPath ? [...pending, opts.notesPath] : pending
    const plan = diskPlan(current, next, paths, opts.skipDiskSync)
    if (!plan.size) return domain.global.set(next)
    try {
      await applyDiskPlan(plan)
    } catch (error) {
      const pendingDiskSync = { rev: next.rev, paths: [...plan.keys()] }
      try {
        await domain.global.set({ ...next, pendingDiskSync })
      } catch (saveErr) {
        logger?.warn?.(`task-board: failed to record pending disk sync at rev ${next.rev}: ${saveErr?.message ?? saveErr}`)
      }
      logger?.warn?.(`task-board: disk sync pending at rev ${next.rev}: ${error?.message ?? error}`)
      throw new OpError(`Board revision ${next.rev} saved, file sync pending. Reload before retrying.`,
        'disk_sync_pending', 503, { rev: next.rev })
    }
    await domain.global.set(next)
  }

  const restoreTarget = async (state, validation, live) => {
    const { meta, canonicalPath, normalizedText } = validation
    const notes = meta.kind === 'update_notes'
    const owner = resolveTask(state, meta.identifier)
    const plan = new Map()
    if (owner) {
      if (notes) plan.set(`tasks/${meta.identifier}.notes.jsonl`, owner.notes.length ? () => serializeNotesJsonl(owner.notes) : null)
      else plan.set(`tasks/${meta.identifier}.md`, () => serializeTaskMd(state, owner))
    } else if (canonicalPath && await readFile(canonicalPath, 'utf8').catch(() => null) === normalizedText) {
      plan.set(relative(canonicalRoot, canonicalPath), null)
    }
    if (live && live !== owner && !notes) {
      plan.set(`tasks/${taskIdentifier(state, live)}.md`, () => serializeTaskMd(state, live))
    }
    await applyDiskPlan(plan)
  }

  const checkDestination = (current, meta, path, live) => {
    const owner = resolveTask(current, meta.identifier)
    const duplicateUid = !live && current.tasks.find(t => t.id === meta.task.id)
    if ((owner && owner.id !== live?.id) || duplicateUid || taskIdentifier(current, meta.task) !== meta.identifier) {
      return makeErr(path, 'rev_conflict', {
        field: 'id',
        got: meta.identifier,
        currentRev: (owner || duplicateUid || live)?.version,
        hint: 'Task number or project changed concurrently. Re-read the board and retry.',
      })
    }
    return taskCommitError(current, meta.task, path, live)
  }

  const commitWrite = async input => {
    if (disposed) return undefined
    let validation = input?.validation ?? null
    if (!validation || !validation.meta) {
      validation = await validateWrite(input)
      if (!validation || validation.ok === false) return validation
    }
    const meta = validation.meta
    if (!meta) return undefined
    const targetPath = validation.canonicalPath || input?.canonicalPath || input?.path
    const recordAcceptedEcho = () => {
      if (typeof input?.afterText === 'string' && targetPath) {
        echoSuppressor.record(targetPath, input.afterText)
      }
    }

    if (meta.kind === 'schema_projects') {
      recordAcceptedEcho()
      await mutateState(current => {
        const now = Date.now()
        const projectIds = new Set(meta.projects.map(p => p.id))
        const globalLabelIds = new Set(current.labels.filter(l => l.projectId === null).map(l => l.id))
        const routines = (current.routines ?? []).map(r => (r.projectId && !projectIds.has(r.projectId)
          ? {
              ...r,
              projectId: null,
              labelIds: r.labelIds.filter(id => globalLabelIds.has(id)),
              version: r.version + 1,
              updatedAt: now,
            }
          : r))
        return {
          state: pruneState({ ...current, rev: current.rev + 1, projects: meta.projects, routines }),
          result: { projects: meta.projects },
        }
      }, { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: validation.receipt }
    }

    if (meta.kind === 'schema_stages') {
      recordAcceptedEcho()
      await mutateState(current => {
        const now = Date.now()
        const prevMap = new Map(current.stages.map(s => [s.id, s]))
        const nextMap = new Map(meta.stages.map(s => [s.id, s]))
        const tasks = current.tasks.map(t => {
          const prevStage = prevMap.get(t.statusId)
          const nextStage = nextMap.get(t.statusId)
          if (!prevStage || !nextStage) return t
          const wasClosed = isClosedCategory(prevStage.category)
          const nowClosed = isClosedCategory(nextStage.category)
          if (wasClosed === nowClosed) return t
          return {
            ...t,
            completedAt: nowClosed ? (t.completedAt ?? now) : null,
            version: t.version + 1,
            updatedAt: now,
          }
        })
        return {
          state: pruneState({ ...current, rev: current.rev + 1, stages: meta.stages, tasks }),
          result: { stages: meta.stages },
        }
      }, { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: validation.receipt }
    }

    if (meta.kind === 'schema_labels') {
      recordAcceptedEcho()
      await mutateState(current => {
        const now = Date.now()
        const keep = new Set(meta.labels.map(l => l.id))
        const tasks = current.tasks.map(t => (t.labelIds.some(id => !keep.has(id))
          ? { ...t, labelIds: t.labelIds.filter(id => keep.has(id)), version: t.version + 1, updatedAt: now }
          : t))
        const routines = (current.routines ?? []).map(r => (r.labelIds.some(id => !keep.has(id))
          ? { ...r, labelIds: r.labelIds.filter(id => keep.has(id)), version: r.version + 1, updatedAt: now }
          : r))
        return {
          state: pruneState({ ...current, rev: current.rev + 1, labels: meta.labels, routines, tasks }),
          result: { labels: meta.labels },
        }
      }, { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: validation.receipt }
    }

    if (meta.kind === 'schema_settings') {
      recordAcceptedEcho()
      await mutateState(current => ({
        state: pruneState({ ...current, rev: current.rev + 1, settings: meta.settings }),
        result: { settings: meta.settings },
      }), { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: validation.receipt }
    }

    if (meta.kind === 'create_task') {
      let conflictErr = null
      let receipt
      await mutateState(async current => {
        conflictErr = checkDestination(current, meta, targetPath)
        if (conflictErr) {
          await restoreTarget(current, validation)
          return { state: current }
        }
        receipt = { ...validation.receipt, ...receiptDetails(current, 'task', meta.task) }
        const projects = current.projects.map(p => (p.id === meta.projectId
          ? { ...p, nextNumber: Math.max(p.nextNumber, meta.number + 1) }
          : p))
        const shifted = !meta.explicitPosition
          ? current.tasks.map(t => (t.statusId === meta.task.statusId ? { ...t, position: t.position + 1 } : t))
          : current.tasks
        const tasks = [...shifted, meta.task]
        return {
          state: pruneState({ ...current, rev: current.rev + 1, projects, tasks }),
          result: { task: meta.task, identifier: meta.identifier },
        }
      }, { changePath: targetPath })
      reservedUids.delete(meta.task.id)
      if (conflictErr) return conflictErr
      recordAcceptedEcho()
      if (meta.draftName) {
        const draftPath = join(canonicalSubdir('tasks'), meta.draftName)
        await clearErrorSidecar(draftPath)
      }
      await clearErrorSidecar(targetPath)
      await appendCreatedLog({
        draft: meta.draftName,
        id: meta.identifier,
        uid: meta.task.id,
        canonicalPath: targetPath,
        rev: 1,
        createdAt: meta.task.createdAt,
      })
      return { ok: true, receipt }
    }

    if (meta.kind === 'update_task') {
      let conflictErr = null
      let receipt
      await mutateState(async current => {
        const live = current.tasks.find(t => t.id === meta.task.id)
        if (!live) {
          conflictErr = makeErr(targetPath, 'invalid_id', {
            field: 'id',
            got: meta.identifier,
            hint: `Task "${meta.identifier}" was deleted concurrently.`,
          })
        } else if (Number.isInteger(meta.baseRev) && live.version !== meta.baseRev) {
          conflictErr = makeErr(targetPath, 'rev_conflict', {
            field: 'rev',
            got: meta.baseRev,
            currentRev: live.version,
            allowed: [live.version],
            hint: `Task changed concurrently (rev ${meta.baseRev} vs current ${live.version}). Re-read the task file before editing.`,
          })
        } else {
          conflictErr = checkDestination(current, meta, targetPath, live)
        }
        if (conflictErr) {
          await restoreTarget(current, validation, live)
          return { state: current }
        }
        receipt = {
          ...validation.receipt,
          ...receiptDetails(current, 'task', meta.task, live),
          ...(meta.oldIdentifier ? { renamedFrom: meta.oldIdentifier } : {}),
        }
        const metaDeps = Array.isArray(meta.task.dependsOn) ? meta.task.dependsOn : []
        if (metaDeps.length > 0) {
          const liveIds = new Set(current.tasks.map(t => t.id))
          const missingDep = metaDeps.find(depId => !liveIds.has(depId))
          const cycleIds = missingDep ? null : detectDependencyCycle(current.tasks, meta.task.id, metaDeps)
          if (missingDep || cycleIds) {
            if (missingDep) {
              conflictErr = makeErr(targetPath, 'dependency_not_found', {
                field: 'dependsOn',
                got: missingDep,
                hint: `Dependency task "${missingDep}" was deleted concurrently.`,
              })
            } else {
              const tasksById = new Map(current.tasks.map(t => [t.id, t]))
              const cycle = cycleIds.map(id => {
                const hit = tasksById.get(id)
                return hit ? taskIdentifier(current, hit) : id
              })
              conflictErr = makeErr(targetPath, 'dependency_cycle', {
                field: 'dependsOn',
                got: metaDeps,
                cycle,
                cycleIds,
                hint: `Dependency cycle detected concurrently: ${cycle.join(' -> ')}.`,
              })
            }
            await restoreTarget(current, validation, live)
            return { state: current, result: {} }
          }
        }
        const now = Date.now()
        const projects = meta.projectChanged
          ? current.projects.map(p => (p.id === meta.projectId ? { ...p, nextNumber: Math.max(p.nextNumber, meta.number + 1) } : p))
          : current.projects
        const tasks = current.tasks.map(t => {
          if (t.id === meta.task.id) return { ...meta.task, notes: t.notes }
          if (meta.projectChanged && t.parentTaskId === meta.task.id) {
            return { ...t, parentTaskId: null, version: t.version + 1, updatedAt: now }
          }
          return t
        })
        const sessionLinks = meta.syncBoundSessionId && current.sessionLinks?.[meta.syncBoundSessionId]?.activeTaskId === meta.task.id
          ? {
              ...current.sessionLinks,
              [meta.syncBoundSessionId]: {
                ...current.sessionLinks[meta.syncBoundSessionId],
                boundSpecRev: meta.task.publishedSpecRev,
                warnEmitted: false,
                updatedAt: now,
              },
            }
          : current.sessionLinks
        return {
          state: pruneState({ ...current, rev: current.rev + 1, projects, tasks, sessionLinks }),
          result: { task: meta.task, identifier: meta.identifier },
        }
      }, { changePath: targetPath })
      if (conflictErr) return conflictErr
      recordAcceptedEcho()
      await clearErrorSidecar(targetPath)
      await unlink(conflictSidecarPathOf(targetPath)).catch(() => {})
      if (input?.path && input.path !== targetPath) {
        await clearErrorSidecar(input.path)
        await unlink(conflictSidecarPathOf(input.path)).catch(() => {})
      }
      return { ok: true, receipt }
    }

    if (meta.kind === 'update_notes') {
      let conflictErr = null
      let receipt
      await mutateState(async current => {
        const live = resolveTask(current, meta.identifier)
        if (!live || live.id !== meta.taskId || sha256(serializeNotesJsonl(live.notes)) !== meta.baseNotes) {
          conflictErr = makeErr(targetPath, 'rev_conflict', {
            field: 'notes',
            currentRev: live?.version,
            hint: 'Task or notes changed concurrently. Re-read the notes file and reapply your changes.',
          })
          await restoreTarget(current, validation)
          return { state: current }
        }
        receipt = { ...validation.receipt, ...receiptDetails(current, 'notes', live) }
        const now = Date.now()
        const tasks = current.tasks.map(t => (t.id === meta.taskId
          ? { ...t, notes: meta.notes, updatedAt: now }
          : t))
        return {
          state: pruneState({ ...current, rev: current.rev + 1, tasks }),
          result: { taskId: meta.taskId, notes: meta.notes },
        }
      }, { changePath: targetPath, notesPath: `tasks/${meta.identifier}.notes.jsonl` })
      if (conflictErr) return conflictErr
      recordAcceptedEcho()
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt }
    }

    if (meta.kind === 'routine') {
      let conflictErr = null
      await mutateState(async current => {
        const existingList = Array.isArray(current.routines) ? current.routines : []
        const live = existingList.find(r => r.id === meta.routine.id)
        if (!meta.isNew) {
          if (!live) {
            conflictErr = makeErr(targetPath, 'invalid_id', {
              field: 'id',
              got: meta.routine.id,
              hint: `Routine "${meta.routine.id}" was deleted concurrently.`,
            })
            return { state: current, result: {} }
          }
          if (Number.isInteger(meta.baseRev) && live.version !== meta.baseRev) {
            conflictErr = makeErr(targetPath, 'rev_conflict', {
              field: 'rev',
              got: meta.baseRev,
              currentRev: live.version,
              allowed: [live.version],
              hint: `Routine changed concurrently (rev ${meta.baseRev} vs current ${live.version}). Re-read the routine file before editing.`,
            })
            const livePath = join(canonicalSubdir('routines'), `${live.id}.md`)
            const liveText = serializeRoutineMd(current, live)
            echoSuppressor.record(livePath, liveText)
            await writeFileAtomic(livePath, liveText, {
              readOnly: false,
              skipIfUnchanged: true,
              echoSuppressor,
            }).catch(() => {})
            return { state: current, result: {} }
          }
        } else if (live) {
          conflictErr = makeErr(targetPath, 'rev_conflict', {
            field: 'rev',
            got: 1,
            currentRev: live.version,
            allowed: [live.version],
            hint: `Routine "${meta.routine.id}" was created concurrently (current rev ${live.version}). Re-read the routine file before editing.`,
          })
          const livePath = join(canonicalSubdir('routines'), `${live.id}.md`)
          const liveText = serializeRoutineMd(current, live)
          echoSuppressor.record(livePath, liveText)
          await writeFileAtomic(livePath, liveText, {
            readOnly: false,
            skipIfUnchanged: true,
            echoSuppressor,
          }).catch(() => {})
          return { state: current, result: {} }
        }
        const alreadyExists = Boolean(live)
        let routines
        if (alreadyExists) {
          routines = existingList.map(r => (r.id === meta.routine.id ? meta.routine : r))
        } else {
          const shifted = !meta.explicitPosition
            ? existingList.map(r => ({ ...r, position: r.position + 1 }))
            : existingList
          routines = [...shifted, meta.routine]
        }
        routines = routines.toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt) || a.id.localeCompare(b.id))
        return {
          state: pruneState({ ...current, rev: current.rev + 1, routines }),
          result: { routine: meta.routine },
        }
      }, { changePath: targetPath })
      if (conflictErr) return conflictErr
      recordAcceptedEcho()
      await clearErrorSidecar(targetPath)
      await unlink(conflictSidecarPathOf(targetPath)).catch(() => {})
      return { ok: true, receipt: validation.receipt }
    }

    if (meta.kind === 'session') {
      recordAcceptedEcho()
      await mutateState(current => {
        const sessionLinks = { ...current.sessionLinks }
        if (meta.activeTaskId) {
          sessionLinks[meta.sessionId] = {
            activeTaskId: meta.activeTaskId,
            boundSpecRev: meta.boundSpecRev ?? null,
            warnEmitted: meta.warnEmitted === true,
            updatedAt: meta.updatedAt,
          }
        } else {
          delete sessionLinks[meta.sessionId]
        }
        return {
          state: pruneState({ ...current, rev: current.rev + 1, sessionLinks }),
          result: { sessionId: meta.sessionId, activeTaskId: meta.activeTaskId },
        }
      }, { changePath: targetPath })
      await clearErrorSidecar(targetPath)
      return { ok: true, receipt: validation.receipt }
    }

    return undefined
  }

  const processExternalChange = async absPath => {
    if (disposed) return
    const info = await classifyPath(absPath)
    if (info.kind === 'outside' || info.kind === 'read_only' || info.kind === 'invalid_path' || info.kind === 'cos_worker_note') return

    const notesBase = info.kind === 'update_notes' ? await readState() : null
    let diskText = null
    try {
      diskText = await readFile(info.canonicalTarget, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') return
    }

    if (diskText === null) {
      const current = await readState().catch(() => null)
      if (!current) return
      if (info.kind === 'session') {
        const matchedSid = Object.keys(current.sessionLinks ?? {}).find(sid => safePathSegment(sid) === info.safeSessionId)
        if (matchedSid) {
          await mutateState(cur => {
            if (!Object.hasOwn(cur.sessionLinks ?? {}, matchedSid)) return { state: cur, result: {} }
            const sessionLinks = { ...cur.sessionLinks }
            delete sessionLinks[matchedSid]
            return { state: pruneState({ ...cur, rev: cur.rev + 1, sessionLinks }), result: {} }
          }, { changePath: info.canonicalTarget })
        }
        await clearErrorSidecar(info.canonicalTarget)
        return
      }
      if (info.kind === 'update_notes') {
        const existing = resolveTask(notesBase, info.identifier)
        if (existing?.notes.length) {
          const validation = validateNotesFile(notesBase, info.canonicalTarget, info.identifier, '')
          const committed = await commitWrite({ validation })
          if (committed?.ok === false) await writeErrorSidecar(info.canonicalTarget, committed.error)
        }
        return
      }
      if (info.kind === 'update_task') {
        const existing = resolveTask(current, info.identifier)
        if (existing) {
          logger?.warn?.(`task-board: tombstone — external unlink detected for ${info.identifier} (${existing.id}); retaining references without silent cascade deletion`)
        }
        return
      }
      if (info.kind === 'routine') {
        const existing = resolveRoutine(current, info.routineId)
        if (existing) {
          await mutateState(cur => {
            if (!resolveRoutine(cur, existing.id)) return { state: cur, result: {} }
            const now = Date.now()
            const routines = (cur.routines ?? []).filter(r => r.id !== existing.id)
            const tasks = cur.tasks.map(t => (t.routineId === existing.id
              ? { ...t, routineId: null, version: t.version + 1, updatedAt: now }
              : t))
            return {
              state: pruneState({ ...cur, rev: cur.rev + 1, routines, tasks }),
              result: { deletedRoutineId: existing.id },
            }
          }, { changePath: info.canonicalTarget })
        }
        await clearErrorSidecar(info.canonicalTarget)
        await unlink(conflictSidecarPathOf(info.canonicalTarget)).catch(() => {})
        return
      }
      if (info.kind.startsWith('schema_')) {
        await syncDiffToDisk(null, current).catch(() => {})
      }
      return
    }

    if (echoSuppressor.isEcho(absPath, diskText) || echoSuppressor.isEcho(info.canonicalTarget, diskText)) {
      return
    }

    const restoreAuthoritativeOnConflict = async err => {
      await writeConflictSidecar(info.canonicalTarget, diskText)
      await writeErrorSidecar(info.canonicalTarget, err)
      await mutateState(async latest => {
        if (info.kind === 'update_task') {
          const existing = resolveTask(latest, info.identifier)
          if (existing) {
            const text = serializeTaskMd(latest, existing)
            echoSuppressor.record(info.canonicalTarget, text)
            await writeFileAtomic(info.canonicalTarget, text, {
              readOnly: false,
              skipIfUnchanged: true,
              echoSuppressor,
            }).catch(() => {})
          }
        } else if (info.kind === 'routine') {
          const existing = resolveRoutine(latest, info.routineId)
          if (existing) {
            const text = serializeRoutineMd(latest, existing)
            echoSuppressor.record(info.canonicalTarget, text)
            await writeFileAtomic(info.canonicalTarget, text, {
              readOnly: false,
              skipIfUnchanged: true,
              echoSuppressor,
            }).catch(() => {})
          }
        }
        return { state: latest, result: {} }
      }).catch(() => {})
    }

    const currentState = notesBase ?? await readState()
    const hostText = serializeHostText(currentState, info)
    if (hostText !== null && diskText.replaceAll('\r\n', '\n') === hostText) {
      echoSuppressor.record(info.canonicalTarget, diskText)
      await clearErrorSidecar(info.canonicalTarget)
      return
    }

    const validation = notesBase ? validateNotesFile(notesBase, info.canonicalTarget, info.identifier, diskText) : await validateWrite({
      path: info.canonicalTarget,
      canonicalPath: info.canonicalTarget,
      beforeText: null,
      afterText: diskText,
    })

    if (!validation || validation.ok === false) {
      const err = validation?.error ?? { code: 'validation_error', path: info.canonicalTarget }
      if (err.code === 'rev_conflict' && (info.kind === 'update_task' || info.kind === 'routine')) {
        await restoreAuthoritativeOnConflict(err)
      } else {
        await writeErrorSidecar(info.canonicalTarget, err)
      }
      return
    }

    const finalPath = validation.canonicalPath || info.canonicalTarget
    const finalText = typeof validation.normalizedText === 'string' ? validation.normalizedText : diskText
    const committed = await commitWrite({
      path: info.canonicalTarget,
      canonicalPath: finalPath,
      beforeText: null,
      afterText: finalText,
      validation,
    })
    if (committed && committed.ok === false) {
      const err = committed.error ?? { code: 'validation_error', path: info.canonicalTarget }
      if (err.code === 'rev_conflict' && (info.kind === 'update_task' || info.kind === 'routine')) {
        await restoreAuthoritativeOnConflict(err)
      } else {
        await writeErrorSidecar(info.canonicalTarget, err)
      }
      return
    }
    if (info.kind === 'create_task' && finalPath !== info.canonicalTarget) {
      await unlink(info.canonicalTarget).catch(() => {})
    }
  }

  const scheduleWatchedFile = (subdir, rawName) => {
    if (disposed || typeof rawName !== 'string' || !rawName) return
    const base = basename(rawName)
    if (!base || base.startsWith('.')) return
    if (base === '_SCHEMA.md' || base === '_created.jsonl' || base === 'assets.json') return
    if (base.endsWith('.error.json') || base.endsWith('.conflict.md')) return
    const absPath = join(canonicalSubdir(subdir), base)
    if (!isWithinDir(canonicalRoot, absPath)) return
    const prev = pendingTimers.get(absPath)
    if (prev) clearTimeout(prev)
    const timer = setTimeout(() => {
      pendingTimers.delete(absPath)
      watchChain = watchChain
        .then(() => processExternalChange(absPath))
        .catch(error => {
          logger?.warn?.(`task-board: watch sync error for ${subdir}/${base}: ${error?.message ?? error}`)
        })
    }, WATCH_DEBOUNCE_MS)
    timer.unref?.()
    pendingTimers.set(absPath, timer)
  }

  const startWatching = async () => {
    if (disposed || watchers.length > 0) return
    for (const subdir of ['schema', 'tasks', 'sessions', 'routines']) {
      if (disposed) return
      const dirPath = canonicalSubdir(subdir)
      await mkdir(dirPath, { recursive: true })
      if (disposed) return
      try {
        const watcher = watch(dirPath, { persistent: false }, (_eventType, filename) => {
          if (typeof filename === 'string' && filename) {
            scheduleWatchedFile(subdir, filename)
          }
        })
        watcher.on('error', error => {
          logger?.warn?.(`task-board: fs.watch error on ${subdir}: ${error?.message ?? error}`)
        })
        watchers.push(watcher)
      } catch (error) {
        logger?.warn?.(`task-board: cannot watch ${dirPath}: ${error?.message ?? error}`)
      }
    }
  }

  const hydrateFromDisk = async fallbackState => {
    const base = fallbackState ?? createInitialState()
    const previousById = new Map(base.tasks.map(task => [task.id, task]))
    const previousByIdent = new Map(base.tasks.map(task => [taskIdentifier(base, task), task]))
    const diagnose = async (path, error) => {
      const hint = error?.message || 'Unreadable board document'
      logger?.warn?.(`task-board: cannot load ${path}: ${hint}`)
      await writeErrorSidecar(path, { code: 'invalid_document', path, hint })
    }
    const readDocument = async (dir, entry) => {
      if (!entry.isFile()) throw new Error('Expected a regular file')
      return readFile(join(dir, entry.name), 'utf8')
    }
    const sDir = canonicalSubdir('schema')
    const tDir = canonicalSubdir('tasks')
    const rDir = canonicalSubdir('routines')
    const sessDir = canonicalSubdir('sessions')

    let projects = base.projects
    let stages = base.stages
    let labels = base.labels
    let settings = base.settings
    let assets = { ...base.assets }
    let foundAny = false

    try {
      const raw = await readFile(join(sDir, 'projects.yaml'), 'utf8')
      const parsed = parseYaml(raw)
      const list = Array.isArray(parsed) ? parsed : (isRecord(parsed) ? parsed.projects : null)
      if (Array.isArray(list) && list.length > 0) {
        projects = list
        foundAny = true
      } else throw new Error('Malformed board schema')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }

    try {
      const raw = await readFile(join(sDir, 'stages.yaml'), 'utf8')
      const parsed = parseYaml(raw)
      const list = Array.isArray(parsed) ? parsed : (isRecord(parsed) ? parsed.stages : null)
      if (Array.isArray(list) && list.length > 0) {
        stages = list
        foundAny = true
      } else throw new Error('Malformed board schema')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }

    try {
      const raw = await readFile(join(sDir, 'labels.yaml'), 'utf8')
      const parsed = parseYaml(raw)
      const list = Array.isArray(parsed) ? parsed : (isRecord(parsed) ? parsed.labels : null)
      if (Array.isArray(list)) {
        labels = list
        foundAny = true
      } else throw new Error('Malformed board schema')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }

    try {
      const raw = await readFile(join(sDir, 'settings.yaml'), 'utf8')
      const parsed = parseYaml(raw)
      if (isRecord(parsed)) {
        const turnEndMove = normalizeTurnEndMove(parsed.turnEndMove, {
          legacyAutoReview: parsed.autoMoveToReviewOnTurnEnd === true,
        })
        settings = {
          turnEndMove,
          autoMoveToReviewOnTurnEnd: turnEndMove === 'review',
          kickoffPromptTemplate: normalizeKickoffTemplate(parsed.kickoffPromptTemplate),
          generateModel: normalizeGenerateModel(parsed.generateModel),
          generateSubtasks: parsed.generateSubtasks === true,
          snapshotPatchOnReview: parsed.snapshotPatchOnReview === true,
        }
        foundAny = true
      } else throw new Error('Malformed board schema')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }

    try {
      const raw = await readFile(join(sDir, 'assets.json'), 'utf8')
      const parsed = JSON.parse(raw)
      if (isRecord(parsed) && isRecord(parsed.assets)) {
        assets = { ...parsed.assets, ...assets }
      } else throw new Error('Malformed board schema')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }

    const tempState = normalizeState({
      version: 1,
      rev: base.rev,
      settings,
      projects,
      stages,
      labels,
      tasks: [],
      sessionLinks: {},
      assets,
    })
    const projectByKey = new Map(tempState.projects.map(p => [p.key.toUpperCase(), p]))
    const projectById = new Map(tempState.projects.map(p => [p.id, p]))

    const readBatch = async (entries, worker, concurrency = 16) => {
      if (entries.length === 0) return []
      const results = Array.from({ length: entries.length })
      let cursor = 0
      const runners = Array.from({ length: Math.min(concurrency, entries.length) }, async () => {
        while (true) {
          const idx = cursor
          cursor += 1
          if (idx >= entries.length) break
          results[idx] = await worker(entries[idx], idx)
        }
      })
      await Promise.all(runners)
      return results
    }

    const routineEntries = await readdir(rDir, { withFileTypes: true })
    const routineTargets = []
    for (const entry of routineEntries) {
      if (entry.name.endsWith('.conflict.md')) continue
      const routineMatch = ROUTINE_MD_RE.exec(entry.name)
      if (!routineMatch) continue
      routineTargets.push({ entry, fileId: routineMatch[1] })
    }
    const routineReads = await readBatch(routineTargets, async target => {
      try {
        return { ok: true, raw: await readDocument(rDir, target.entry) }
      } catch (error) {
        return { ok: false, error }
      }
    })
    const routines = []
    for (let i = 0; i < routineTargets.length; i += 1) {
      const { entry, fileId } = routineTargets[i]
      const readRes = routineReads[i]
      try {
        if (!readRes.ok) throw readRes.error
        const doc = parseFrontmatterDoc(readRes.raw)
        if (!doc.ok) throw new Error(doc.error.hint)
        if (typeof doc.data.title !== 'string' || !doc.data.title.trim()) throw new Error('Missing routine title')
        const d = doc.data
        const id = typeof d.id === 'string' && d.id.trim() ? d.id.trim() : fileId
        const rawProj = d.project ?? d.projectId
        const proj = rawProj !== undefined && rawProj !== null && String(rawProj).trim() !== ''
          ? resolveProject(tempState, String(rawProj).trim())
          : null
        const projectId = proj ? proj.id : null
        const availLabels = labelsForProject(tempState, projectId)
        const rawLabels = Array.isArray(d.labels) ? d.labels : (Array.isArray(d.labelIds) ? d.labelIds : [])
        const labelIds = rawLabels
          .map(tok => availLabels.find(l => l.id === tok || asciiLower(l.name) === asciiLower(tok))?.id)
          .filter(Boolean)
        routines.push({
          id,
          title: typeof d.title === 'string' && d.title.trim() ? d.title.trim() : id,
          description: doc.body,
          projectId,
          priority: typeof d.priority === 'string' && PRIORITIES.includes(d.priority) ? d.priority : 'none',
          labelIds,
          cadenceDays: normalizeCadenceDays(d.cadenceDays),
          useWorktree: d.useWorktree === true,
          modelSelection: normalizeRoutineModel(d.modelSelection),
          pinned: d.pinned === true,
          position: Number.isFinite(d.position) ? d.position : routines.length,
          runCount: Number.isInteger(d.runCount) && d.runCount >= 0 ? d.runCount : 0,
          lastRunAt: Number.isFinite(d.lastRunAt) ? d.lastRunAt : null,
          lastTaskId: typeof d.lastTaskId === 'string' && d.lastTaskId.trim() ? d.lastTaskId.trim() : null,
          version: Number.isInteger(d.rev) && d.rev >= 1 ? d.rev : 1,
          createdAt: Number.isFinite(d.createdAt) ? d.createdAt : Date.now(),
          updatedAt: Number.isFinite(d.updatedAt) ? d.updatedAt : Date.now(),
        })
        foundAny = true
      } catch (error) {
        await diagnose(join(rDir, entry.name), error)
        const previous = base.routines.find(routine => routine.id === fileId)
        if (previous) routines.push({ ...previous })
      }
    }

    const notesByIdent = new Map()
    const taskEntries = await readdir(tDir, { withFileTypes: true })
    const noteTargets = []
    const taskTargets = []
    for (const entry of taskEntries) {
      const notesMatch = TASK_NOTES_RE.exec(entry.name)
      if (notesMatch) {
        noteTargets.push({ entry, ident: `${notesMatch[1]}-${notesMatch[2]}` })
        continue
      }
      const taskMatch = TASK_MD_RE.exec(entry.name)
      if (taskMatch) {
        const fileKey = taskMatch[1].toUpperCase()
        const fileNum = Number(taskMatch[2])
        taskTargets.push({ entry, fileKey, fileNum, ident: `${fileKey}-${fileNum}` })
      }
    }

    const [noteReads, taskReads] = await Promise.all([
      readBatch(noteTargets, async target => {
        try {
          return { ok: true, raw: await readDocument(tDir, target.entry) }
        } catch (error) {
          return { ok: false, error }
        }
      }),
      readBatch(taskTargets, async target => {
        try {
          return { ok: true, raw: await readDocument(tDir, target.entry) }
        } catch (error) {
          return { ok: false, error }
        }
      }),
    ])

    for (let i = 0; i < noteTargets.length; i += 1) {
      const { entry, ident } = noteTargets[i]
      const readRes = noteReads[i]
      try {
        if (!readRes.ok) throw readRes.error
        const parsedNotes = []
        for (const line of readRes.raw.split('\n')) {
          const trimmed = line.trim()
          if (!trimmed) continue
          const obj = JSON.parse(trimmed)
          if (!isRecord(obj) || typeof obj.id !== 'string' || typeof obj.body !== 'string') throw new Error('Invalid task note')
          parsedNotes.push({
            id: obj.id,
            author: obj.author === 'agent' ? 'agent' : 'user',
            sessionId: typeof obj.sessionId === 'string' && obj.sessionId ? obj.sessionId : null,
            body: obj.body,
            createdAt: Number.isFinite(obj.ts) ? obj.ts : (Number.isFinite(obj.createdAt) ? obj.createdAt : Date.now()),
          })
        }
        notesByIdent.set(ident, parsedNotes.slice(-MAX_NOTES_PER_TASK))
      } catch (error) {
        await diagnose(join(tDir, entry.name), error)
        notesByIdent.set(ident, previousByIdent.get(ident)?.notes ?? [])
      }
    }

    const tasks = []
    for (let i = 0; i < taskTargets.length; i += 1) {
      const { entry, fileKey, fileNum, ident } = taskTargets[i]
      const readRes = taskReads[i]
      try {
        if (!readRes.ok) throw readRes.error
        const doc = parseFrontmatterDoc(readRes.raw)
        if (!doc.ok) throw new Error(doc.error.hint)
        const d = doc.data
        const proj = projectById.get(d.project) ?? projectByKey.get(fileKey)
        if (!proj || proj.key !== fileKey) throw new Error('Task project does not match its file')
        const stage = d.stage ? resolveStage(tempState, proj.id, d.stage) : defaultStageForProject(tempState, proj.id)
        if (!stage || typeof d.title !== 'string' || !d.title.trim()) throw new Error('Invalid task stage or title')
        const owner = previousByIdent.get(ident)
        if (owner && owner.id !== d.uid) throw new Error('Task uid does not match the previous owner')
        const availLabels = labelsForProject(tempState, proj.id)
        const rawLabels = Array.isArray(d.labels) ? d.labels : []
        const labelIds = rawLabels
          .map(tok => availLabels.find(l => l.id === tok || asciiLower(l.name) === asciiLower(tok))?.id)
          .filter(Boolean)
        const previous = previousById.get(d.uid)
        const publishedSpecRev = Number.isInteger(d.publishedSpecRev) && d.publishedSpecRev >= 1 ? d.publishedSpecRev : 1
        const baseline = typeof d.publishedDescription === 'string'
          ? d
          : (previous?.publishedSpecRev === publishedSpecRev && typeof previous.publishedDescription === 'string' ? previous : d)
        const hasDraft = d.specRev > publishedSpecRev
        tasks.push({
          sessionTitles: d.sessionTitles ?? previous?.sessionTitles,
          ...(hasDraft ? { publishedTitle: baseline.publishedTitle, publishedDescription: baseline.publishedDescription }
            : { publishedTitle: d.title, publishedDescription: doc.body }),
          id: typeof d.uid === 'string' && d.uid.trim() ? d.uid.trim() : makeId('tsk'),
          projectId: proj.id,
          number: fileNum,
          title: typeof d.title === 'string' && d.title.trim() ? d.title.trim() : ident,
          description: doc.body,
          statusId: stage.id,
          priority: typeof d.priority === 'string' && PRIORITIES.includes(d.priority) ? d.priority : 'none',
          position: Number.isFinite(d.position) ? d.position : tasks.length,
          labelIds,
          parentTaskId: typeof d.parent === 'string' && d.parent.trim() ? d.parent.trim() : null,
          dependsOn: Array.isArray(d.dependsOn)
            ? d.dependsOn.filter(s => typeof s === 'string' && s.trim()).map(s => s.trim())
            : [],
          routineId: typeof d.routineId === 'string' && d.routineId.trim() ? d.routineId.trim() : null,
          dueAt: typeof d.dueAt === 'string' && ISO_DATE_RE.test(d.dueAt) ? d.dueAt : null,
          primarySessionId: typeof d.primarySessionId === 'string' && d.primarySessionId.trim() ? d.primarySessionId.trim() : null,
          sessionIds: Array.isArray(d.sessionIds) ? d.sessionIds.filter(s => typeof s === 'string' && s.trim()) : [],
          links: Array.isArray(d.links) ? d.links : [],
          evidences: Array.isArray(d.evidences) ? d.evidences : [],
          notes: notesByIdent.get(ident) ?? [],
          specRev: Number.isInteger(d.specRev) && d.specRev >= 1 ? d.specRev : 1,
          publishedSpecRev,
          version: Number.isInteger(d.rev) && d.rev >= 1 ? d.rev : 1,
          createdAt: Number.isFinite(d.createdAt) ? d.createdAt : Date.now(),
          updatedAt: Number.isFinite(d.updatedAt) ? d.updatedAt : Date.now(),
          completedAt: Number.isFinite(d.completedAt) ? d.completedAt : null,
        })
        foundAny = true
      } catch (error) {
        await diagnose(join(tDir, entry.name), error)
        const previous = previousByIdent.get(ident)
        if (previous) tasks.push({ ...previous })
      }
    }

    const sessionLinks = {}
    const sessEntries = await readdir(sessDir, { withFileTypes: true })
    const sessTargets = []
    for (const entry of sessEntries) {
      if (entry.name.endsWith('.error.json') || entry.name.endsWith('.conflict.md')) continue
      const sessMatch = SESSION_JSON_RE.exec(entry.name)
      if (!sessMatch) continue
      sessTargets.push({ entry, seg: sessMatch[1] })
    }
    const sessReads = await readBatch(sessTargets, async target => {
      try {
        return { ok: true, raw: await readDocument(sessDir, target.entry) }
      } catch (error) {
        return { ok: false, error }
      }
    })
    for (let i = 0; i < sessTargets.length; i += 1) {
      const { entry, seg } = sessTargets[i]
      const readRes = sessReads[i]
      try {
        if (!readRes.ok) throw readRes.error
        const parsed = JSON.parse(readRes.raw)
        if (isRecord(parsed) && parsed.activeTaskId === null) continue
        if (!isRecord(parsed) || typeof parsed.activeTaskId !== 'string' || !parsed.activeTaskId) throw new Error('Invalid session binding')
        const sid = typeof parsed.sessionId === 'string' && parsed.sessionId.trim() ? parsed.sessionId.trim() : seg
        sessionLinks[sid] = {
          activeTaskId: parsed.activeTaskId,
          ...(Number.isInteger(parsed.boundSpecRev) && parsed.boundSpecRev >= 1 ? { boundSpecRev: parsed.boundSpecRev } : {}),
          ...(typeof parsed.warnEmitted === 'boolean' ? { warnEmitted: parsed.warnEmitted } : {}),
          updatedAt: Number.isFinite(parsed.updatedAt) ? parsed.updatedAt : Date.now(),
        }
        foundAny = true
      } catch (error) {
        await diagnose(join(sessDir, entry.name), error)
        const sid = Object.keys(base.sessionLinks).find(key => safePathSegment(key) === seg)
        if (sid) sessionLinks[sid] = base.sessionLinks[sid]
      }
    }

    if (!foundAny) return { foundAny: false, state: base }
    const taskIdById = new Map()
    const taskIdByIdent = new Map()
    for (const task of tasks) {
      taskIdById.set(task.id, task.id)
      const proj = projectById.get(task.projectId)
      if (proj) taskIdByIdent.set(`${proj.key.toUpperCase()}-${task.number}`, task.id)
    }
    for (const task of tasks) {
      if (!Array.isArray(task.dependsOn) || task.dependsOn.length === 0) continue
      task.dependsOn = task.dependsOn.map(token => {
        if (typeof token !== 'string') return token
        const exact = taskIdById.get(token)
        if (exact) return exact
        const identHit = taskIdByIdent.get(token.trim().toUpperCase())
        return identHit ?? token
      })
    }
    const hydrated = normalizeState({
      version: 1,
      rev: Math.max(base.rev, 1),
      settings,
      projects,
      stages,
      labels,
      routines,
      tasks,
      sessionLinks,
      assets,
    })
    return { foundAny: true, state: hydrated }
  }

  const verifyExportedReadable = async exportedState => {
    const sDir = canonicalSubdir('schema')
    const tDir = canonicalSubdir('tasks')
    const rDir = canonicalSubdir('routines')
    for (const name of ['projects.yaml', 'stages.yaml', 'labels.yaml', 'settings.yaml']) {
      const raw = await readFile(join(sDir, name), 'utf8')
      parseYaml(raw)
    }
    JSON.parse(await readFile(join(sDir, 'assets.json'), 'utf8'))
    for (const task of exportedState.tasks) {
      const ident = taskIdentifier(exportedState, task)
      const raw = await readFile(join(tDir, `${ident}.md`), 'utf8')
      const doc = parseFrontmatterDoc(raw)
      if (!doc.ok || doc.data.uid !== task.id) {
        throw new Error(`Migration verification failed for ${ident}.md`)
      }
    }
    for (const routine of exportedState.routines ?? []) {
      const raw = await readFile(join(rDir, `${routine.id}.md`), 'utf8')
      const doc = parseFrontmatterDoc(raw)
      if (!doc.ok || doc.data.id !== routine.id) {
        throw new Error(`Migration verification failed for routines/${routine.id}.md`)
      }
    }
  }

  const writeRuntimeSnapshot = snapshot => {
    if (disposed) return runtimeChain
    const payload = `${JSON.stringify({
      version: 1,
      updatedAt: Date.now(),
      sessions: isRecord(snapshot) ? snapshot : {},
    }, null, 2)}\n`
    runtimeChain = runtimeChain
      .then(() => writeFileAtomic(runtimeFile, payload, { readOnly: true, skipIfUnchanged: true }))
      .catch(() => {})
    return runtimeChain
  }

  const scheduleRuntimeExport = getSnapshot => {
    if (disposed) return
    if (runtimeTimer) clearTimeout(runtimeTimer)
    runtimeTimer = setTimeout(() => {
      runtimeTimer = null
      if (!disposed) void writeRuntimeSnapshot(getSnapshot())
    }, 80)
    runtimeTimer.unref?.()
  }

  const initialize = async domain => {
    await mkdir(root, { recursive: true })
    canonicalRoot = await canonicalizeNearest(root)
    let hasMigrated = false
    try {
      await stat(migratedFile)
      hasMigrated = true
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }

    const saved = normalizeState(domain.global.get())
    const domainState = withReservedNumbers(saved)
    const pending = new Set(saved.pendingDiskSync?.paths)
    if (hasMigrated) {
      const missing = new Set()
      for (const dir of ['schema', 'tasks', 'routines', 'sessions']) {
        try {
          await stat(canonicalSubdir(dir))
        } catch (error) {
          if (error?.code !== 'ENOENT') throw error
          missing.add(dir)
        }
      }
      if (missing.size) {
        for (const path of diskPlan(null, domainState).keys()) {
          if (missing.has(path.split('/')[0])) pending.add(path)
        }
      }
    }
    if (pending.size) {
      await persistState(domain, { ...saved, pendingDiskSync: { rev: saved.rev, paths: [...pending] } }, domainState, { skipDiskSync: true })
    }
    for (const dir of [schemaDir, tasksDir, routinesDir, sessionsDir]) await mkdir(dir, { recursive: true })
    await writeFileAtomic(join(canonicalRoot, '_SCHEMA.md'), BOARD_SCHEMA_MD, {
      readOnly: true,
      skipIfUnchanged: true,
      echoSuppressor,
    })

    let activeState = domainState
    if (!hasMigrated && hasDomainData(domainState)) {
      await syncDiffToDisk(null, domainState)
      await verifyExportedReadable(domainState)
    } else {
      const disk = await hydrateFromDisk(domainState)
      if (disk.foundAny) {
        activeState = disk.state
        if (JSON.stringify(activeState) !== JSON.stringify(domainState)) {
          activeState = { ...activeState, rev: Math.max(domainState.rev, activeState.rev) + 1 }
          await domain.global.set(activeState)
        }
      } else {
        await syncDiffToDisk(null, domainState)
      }
    }

    if (!hasMigrated) {
      const marker = { version: 1, migratedAt: Date.now(), sourceDomain: 'task_board', itemCount: activeState.tasks.length }
      await writeFileAtomic(migratedFile, `${JSON.stringify(marker, null, 2)}\n`, {
        readOnly: true,
        skipIfUnchanged: true,
        echoSuppressor,
      })
    }

    for (const project of activeState.projects) {
      reservedNumbers.set(project.id, Math.max(project.nextNumber, reservedNumbers.get(project.id) ?? 1))
    }

    if (!disposed) {
      await startWatching()
    }
    return {
      canonicalRoot,
      schemaFile: join(canonicalRoot, '_SCHEMA.md'),
      tasksDir: canonicalSubdir('tasks'),
      routinesDir: canonicalSubdir('routines'),
      state: activeState,
    }
  }

  const restoreFromBackup = async files => {
    if (disposed || !Array.isArray(files) || files.length === 0) return
    for (const file of files) {
      if (!file || typeof file.targetPath !== 'string' || typeof file.content !== 'string') continue
      const safePath = await assertRealpathWithin(canonicalRoot, file.targetPath)
      await writeFileAtomic(safePath, file.content, { echoSuppressor })
      await clearErrorSidecar(safePath)
    }
    const current = await readState()
    const disk = await hydrateFromDisk(current)
    if (disk.foundAny) {
      const nextRev = Math.max(current.rev, disk.state.rev) + 1
      await mutateState(() => ({
        state: { ...disk.state, rev: nextRev },
        result: { restored: true },
      }), { skipDiskSync: true })
    }
  }

  const dispose = async () => {
    disposed = true
    if (runtimeTimer) {
      clearTimeout(runtimeTimer)
      runtimeTimer = null
    }
    for (const timer of pendingTimers.values()) clearTimeout(timer)
    pendingTimers.clear()
    while (watchers.length > 0) {
      const w = watchers.pop()
      try { w.close() } catch {}
    }
    echoSuppressor.clear()
    reservedNumbers.clear()
    reservedUids.clear()
    await Promise.allSettled([watchChain, createdLogChain, runtimeChain])
  }

  return {
    get root() { return canonicalRoot },
    get schemaFile() { return join(canonicalRoot, '_SCHEMA.md') },
    get tasksDir() { return canonicalSubdir('tasks') },
    get routinesDir() { return canonicalSubdir('routines') },
    get patchesDir() { return canonicalSubdir('patches') },
    runtimeFile,
    createdLogFile,
    migratedFile,
    initialize,
    withReservedNumbers,
    persistState,
    syncDiffToDisk,
    validateWrite,
    commitWrite,
    restoreFromBackup,
    writeRuntimeSnapshot,
    scheduleRuntimeExport,
    emitChange(rev, path) {
      bus?.emitChange?.({ mount: 'board', rev, ...(path ? { path } : {}) })
    },
    dispose,
  }
}
