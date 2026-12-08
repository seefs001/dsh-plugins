#!/usr/bin/env node
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', '.next', 'out', 'coverage'])
const PLACEHOLDER_RE = /[<>{}*]|^\.{2,3}$|\/\.{3}\b|path\/to\/|example\.com|your[-_]/i
const MD_LINK_RE = /(?<!!)\[[^\]]+\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g

function parseArgs(argv) {
  const out = { cwd: process.cwd(), dshHome: '', project: '', createTasks: false, json: false }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--cwd' && argv[i + 1]) {
      out.cwd = argv[++i]
    } else if (arg === '--dsh-home' && argv[i + 1]) {
      out.dshHome = argv[++i]
    } else if (arg === '--project' && argv[i + 1]) {
      out.project = argv[++i]
    } else if (arg === '--create-tasks') {
      out.createTasks = true
    } else if (arg === '--json') {
      out.json = true
    }
  }
  return out
}

function expandHome(rawPath) {
  if (typeof rawPath !== 'string') return ''
  const trimmed = rawPath.trim()
  if (!trimmed) return ''
  if (trimmed === '~') return homedir()
  if (trimmed.startsWith('~/')) return `${homedir()}${trimmed.slice(1)}`
  return trimmed
}

async function exists(targetPath) {
  try {
    await access(targetPath)
    return true
  } catch {
    return false
  }
}

async function collectTargetDocs(repoRoot) {
  const found = []
  const topNames = ['AGENTS.md', 'CLAUDE.md', 'CONTRIBUTING.md', 'README.md', 'README.zh.md']
  for (const name of topNames) {
    const full = join(repoRoot, name)
    if (await exists(full)) found.push(full)
  }

  const walkNamed = async (dir, matcher, depth = 0, maxDepth = 3) => {
    if (depth > maxDepth || !(await exists(dir))) return
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        await walkNamed(full, matcher, depth + 1, maxDepth)
      } else if (entry.isFile() && matcher(entry.name)) {
        found.push(full)
      }
    }
  }

  await walkNamed(join(repoRoot, 'packages'), name => name === 'AGENTS.md' || name === 'CLAUDE.md', 0, 2)
  await walkNamed(join(repoRoot, '.agents', 'skills'), name => name === 'SKILL.md', 0, 2)
  await walkNamed(join(repoRoot, '.dsh', 'skills'), name => name === 'SKILL.md', 0, 2)
  return [...new Set(found)].toSorted()
}

function stripFencedCode(lines) {
  const out = []
  let inFence = false
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]
    if (/^\s*(`{3,}|~{3,})/.test(line)) {
      inFence = !inFence
      out.push('')
      continue
    }
    out.push(inFence ? '' : line)
  }
  return out
}

function normalizeLinkTarget(raw) {
  const trimmed = String(raw ?? '').trim().replace(/^<|>$/g, '')
  if (!trimmed || trimmed.startsWith('#')) return ''
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) return ''
  const noFrag = trimmed.split('#')[0].split('?')[0].trim()
  if (!noFrag || isAbsolute(noFrag) || PLACEHOLDER_RE.test(noFrag)) return ''
  return noFrag
}

async function scanDoc(repoRoot, filePath) {
  const raw = await readFile(filePath, 'utf8')
  const cleanLines = stripFencedCode(raw.split(/\r?\n/))
  const broken = []
  const fileDir = dirname(filePath)
  for (let idx = 0; idx < cleanLines.length; idx += 1) {
    const line = cleanLines[idx]
    if (!line) continue
    MD_LINK_RE.lastIndex = 0
    let match
    while ((match = MD_LINK_RE.exec(line)) !== null) {
      const target = normalizeLinkTarget(match[1])
      if (!target) continue
      const relCandidate = resolve(fileDir, target)
      const rootCandidate = resolve(repoRoot, target)
      if ((await exists(relCandidate)) || (await exists(rootCandidate))) continue
      broken.push({
        source: relative(repoRoot, filePath) || filePath,
        line: idx + 1,
        ref: target,
      })
    }
  }
  return broken
}

async function createPatrolTask({ dshHome, repoRoot, project, broken }) {
  const tasksDir = join(dshHome, 'fs', 'board', 'tasks')
  if (!(await exists(tasksDir))) {
    return { created: false, reason: 'board_tasks_dir_missing' }
  }
  const day = new Date().toISOString().slice(0, 10)
  const repoSlug = (repoRoot.split('/').filter(Boolean).at(-1) || 'repo').replace(/[^a-zA-Z0-9._-]/g, '-')
  const title = `Patrol: fix ${broken.length} broken doc link(s) in ${repoSlug} (${day})`
  const existingFiles = await readdir(tasksDir).catch(() => [])
  for (const name of existingFiles) {
    if (!name.endsWith('.md')) continue
    const text = await readFile(join(tasksDir, name), 'utf8').catch(() => '')
    if (text.includes(`title: ${title}`) || text.includes(`title: "${title}"`)) {
      return { created: false, reason: 'already_exists', existingFile: join(tasksDir, name) }
    }
  }
  const lines = [
    '---',
    ...(project ? [`project: ${project}`] : []),
    `title: ${JSON.stringify(title)}`,
    'priority: low',
    'labels: [lbl_size_s, lbl_kind_instruction]',
    '---',
    '',
    `Automated stale-reference patrol detected ${broken.length} broken local link(s) under \`${repoRoot}\`:`,
    '',
    ...broken.slice(0, 40).map(item => `- [ ] \`${item.source}:${item.line}\` -> \`${item.ref}\``),
    '',
  ]
  const draftName = `new-patrol-${repoSlug}-${day.replace(/-/g, '')}.md`
  const draftPath = join(tasksDir, draftName)
  await mkdir(tasksDir, { recursive: true })
  await writeFile(draftPath, lines.join('\n'), 'utf8')
  return { created: true, draftPath }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  const repoRoot = resolve(expandHome(args.cwd) || process.cwd())
  const dshHome = resolve(expandHome(args.dshHome || process.env.DSH_HOME || join(homedir(), '.dsh')))
  const docs = await collectTargetDocs(repoRoot)
  const broken = []
  for (const filePath of docs) {
    const items = await scanDoc(repoRoot, filePath)
    broken.push(...items)
  }

  let taskOutcome = null
  if (args.createTasks && broken.length > 0) {
    taskOutcome = await createPatrolTask({
      dshHome,
      repoRoot,
      project: args.project,
      broken,
    })
  }

  const report = {
    cwd: repoRoot,
    scannedFiles: docs.length,
    brokenCount: broken.length,
    broken,
    ...(taskOutcome ? { taskOutcome } : {}),
  }

  if (args.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
  } else {
    process.stdout.write(`Scanned ${docs.length} doc file(s) in ${repoRoot}: ${broken.length} broken link(s).\n`)
    for (const item of broken) {
      process.stdout.write(`  - ${item.source}:${item.line} -> ${item.ref}\n`)
    }
    if (taskOutcome?.created) {
      process.stdout.write(`Created draft board task: ${taskOutcome.draftPath}\n`)
    } else if (taskOutcome) {
      process.stdout.write(`Skipped board task creation (${taskOutcome.reason}).\n`)
    }
  }
}

main().catch(err => {
  process.stderr.write(`${err?.message ?? err}\n`)
  process.exit(1)
})
