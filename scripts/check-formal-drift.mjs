#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './dsh-contract.mjs'

const STRICT = process.argv.includes('--strict')
const SKILLS = [
  {
    name: 'verify-host-concurrency-formal',
    path: '.agents/skills/verify-host-concurrency-formal/SKILL.md',
  },
  {
    name: 'verify-acp-lifecycle-formal',
    path: '.agents/skills/verify-acp-lifecycle-formal/SKILL.md',
  },
]

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
}

function parseSkill(relPath) {
  const fullPath = join(ROOT, relPath)
  const content = readFileSync(fullPath, 'utf8')
  const diffBlock = /```bash\s*\n([\s\S]*?)```/g
  for (const match of diffBlock[Symbol.matchAll](content)) {
    const normalized = match[1].replace(/\\\r?\n/g, ' ')
    const cmd = /\bgit\s+diff\s+([0-9a-f]{7,40})\s+--\s+([^\n]+)/.exec(normalized)
    if (!cmd) continue
    const syncCommit = cmd[1]
    const paths = cmd[2]
      .trim()
      .split(/\s+/)
      .map(token => token.replace(/^['"]|['"]$/g, ''))
      .filter(Boolean)
    return { syncCommit, paths }
  }
  throw new Error(`could not parse sync commit and covered paths from ${relPath}`)
}

function parseNameStatus(raw) {
  if (!raw) return []
  return raw
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => line.replace(/\t+/g, ' '))
}

let driftedSkills = 0

for (const skill of SKILLS) {
  const { syncCommit, paths } = parseSkill(skill.path)
  const totalBehind = Number(git(['rev-list', '--count', `${syncCommit}..HEAD`]))
  const coveredBehind = Number(git(['rev-list', '--count', `${syncCommit}..HEAD`, '--', ...paths]))
  const committedDiff = parseNameStatus(git(['diff', '--name-status', `${syncCommit}..HEAD`, '--', ...paths]))
  const workingTreeDiff = parseNameStatus(git(['diff', '--name-status', 'HEAD', '--', ...paths]))
  const missingPaths = paths.filter(rel => !existsSync(join(ROOT, rel)))

  const hasDrift = committedDiff.length > 0 || workingTreeDiff.length > 0 || missingPaths.length > 0
  if (!hasDrift) {
    console.log(
      `✔ ${skill.name}: sync ${syncCommit} matches all ${paths.length} covered file(s)`
      + ` (${totalBehind} unrelated commits since sync)`,
    )
    continue
  }

  driftedSkills += 1
  const parts = [
    `${totalBehind} commits behind HEAD`,
    `${coveredBehind} touching covered paths`,
    `${committedDiff.length} committed diff`,
  ]
  if (workingTreeDiff.length > 0) parts.push(`${workingTreeDiff.length} uncommitted`)
  if (missingPaths.length > 0) parts.push(`${missingPaths.length} missing`)
  console.warn(`⚠ ${skill.name}: sync ${syncCommit} drifted (${parts.join(', ')})`)
  for (const entry of committedDiff) console.warn(`  - ${entry}`)
  for (const entry of workingTreeDiff) console.warn(`  - WT ${entry}`)
  for (const rel of missingPaths) {
    const alreadyDeleted = committedDiff.some(entry => entry.endsWith(` ${rel}`) && entry.startsWith('D '))
    if (!alreadyDeleted) console.warn(`  - MISSING ${rel}`)
  }
}

if (driftedSkills > 0) {
  if (STRICT) {
    console.error(`✖ formal verification drift detected in ${driftedSkills} skill(s) (--strict)`)
    process.exit(1)
  }
  console.warn(`ℹ ${driftedSkills} formal verification skill(s) drifted; re-run with --strict to block release/sign-off`)
}
