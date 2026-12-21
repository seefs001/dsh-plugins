#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { transform } from '../packages/task-board/node_modules/esbuild/lib/main.js'
import {
  CLIENT_SRC_RE,
  CUSTOM_CLIENT_BUILDS,
  PACKAGES,
  ROOT,
  validateClientBundleHeader,
} from './dsh-contract.mjs'

const LINT_EXT_RE = /\.(?:[cm]?js|tsx?)$/
const LINT_ROOT_RE = /^(?:packages|scripts|test-utils|apps\/docs\/(?:app|components|lib))\//
const FULL_LINT_TRIGGERS = new Set(['.oxlintrc.json', 'scripts/oxlint-plugin.mjs'])
const FULL_TEST_TRIGGERS = new Set(['scripts/dsh-contract.mjs'])
const VALIDATE_TRIGGER_RE = /^(?:packages\/|scripts\/|README(?:\.zh)?\.md$|apps\/docs\/(?:lib\/plugins\.ts|content\/docs\/)|\.oxlintrc\.json$)/

function parseCliArgs(argv) {
  let base = null
  let staged = false
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--staged') {
      staged = true
    } else if (arg === '--base') {
      base = argv[i + 1] ?? null
      i += 1
    } else if (arg.startsWith('--base=')) {
      base = arg.slice('--base='.length)
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/check-changed.mjs [--staged | --base <git-ref>]')
      process.exit(0)
    }
  }
  return { base, staged }
}

function runGit(args) {
  const res = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' })
  if (res.status !== 0) return []
  return res.stdout.split('\n').map(line => line.trim()).filter(Boolean)
}

function collectChangedFiles({ base, staged }) {
  const files = new Set()
  if (staged) {
    for (const file of runGit(['diff', '--name-only', '--cached'])) files.add(file)
  } else if (base) {
    for (const file of runGit(['diff', '--name-only', `${base}...HEAD`])) files.add(file)
    for (const file of runGit(['diff', '--name-only'])) files.add(file)
    for (const file of runGit(['ls-files', '--others', '--exclude-standard'])) files.add(file)
  } else {
    for (const file of runGit(['diff', '--name-only', 'HEAD'])) files.add(file)
    for (const file of runGit(['ls-files', '--others', '--exclude-standard'])) files.add(file)
  }
  return [...files].toSorted()
}

function resolveOutPath(pkgDir, pkg, fileName) {
  const clientExport = pkg.exports?.['./client']
  if (!clientExport) throw new Error(`${pkg.name}: missing exports["./client"]`)
  return join(dirname(join(pkgDir, clientExport)), fileName)
}

async function checkClientsForPackages(slugs) {
  let checked = 0
  const stale = []
  for (const slug of slugs) {
    const customScript = CUSTOM_CLIENT_BUILDS.get(slug)
    if (customScript) {
      const res = spawnSync(process.execPath, [customScript, '--check'], { cwd: ROOT, stdio: 'inherit' })
      if (res.status !== 0) return { ok: false, checked }
      checked += 1
      continue
    }
    const pkgDir = join(PACKAGES, slug)
    const srcDir = join(pkgDir, 'src')
    if (!existsSync(srcDir)) continue
    const sources = readdirSync(srcDir).toSorted().filter(name => CLIENT_SRC_RE.test(name))
    if (sources.length === 0) continue
    const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
    for (const fileName of sources) {
      const srcText = readFileSync(join(srcDir, fileName), 'utf8')
      const result = await transform(srcText, {
        loader: 'js',
        minify: true,
        target: 'es2022',
        legalComments: 'none',
      })
      const outText = `${result.code.trimEnd()}\n`
      validateClientBundleHeader(pkg.name, fileName, outText)
      const outPath = resolveOutPath(pkgDir, pkg, fileName)
      const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null
      if (current !== outText) stale.push(`${slug}/${fileName}`)
      checked += 1
    }
  }
  if (stale.length > 0) {
    console.error(`✖ ${stale.length} changed client bundle(s) out of sync (run pnpm run build:clients):`)
    for (const item of stale) console.error(`  - ${item}`)
    return { ok: false, checked }
  }
  if (checked > 0) console.log(`✔ ${checked} changed client check(s) match src/`)
  return { ok: true, checked }
}

function runCommand(cmd, args) {
  const res = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' })
  return res.status === 0
}

function collectTestsForPackages(slugs) {
  const testFiles = []
  for (const slug of slugs) {
    const testDir = join(PACKAGES, slug, 'test')
    if (!existsSync(testDir)) continue
    for (const entry of readdirSync(testDir).toSorted()) {
      if (entry.endsWith('.test.js')) testFiles.push(`packages/${slug}/test/${entry}`)
    }
  }
  return testFiles
}

const startedAt = Date.now()
const options = parseCliArgs(process.argv.slice(2))
const changedFiles = collectChangedFiles(options)

if (changedFiles.length === 0) {
  console.log('✔ no changed files to check')
  process.exit(0)
}

const changedPackages = new Set()
const clientCheckPackages = new Set()
const lintFiles = []
let needFullLint = false
let needFullTests = false
let needValidate = false
let needDocsTypecheckHint = false

for (const file of changedFiles) {
  if (FULL_LINT_TRIGGERS.has(file)) needFullLint = true
  if (FULL_TEST_TRIGGERS.has(file) || file.startsWith('test-utils/')) needFullTests = true
  if (VALIDATE_TRIGGER_RE.test(file)) needValidate = true
  if (/^apps\/docs\/(?:app|components|lib)\/.*\.tsx?$/.test(file)) needDocsTypecheckHint = true

  const pkgMatch = /^packages\/([^/]+)\/(.+)$/.exec(file)
  if (pkgMatch) {
    const slug = pkgMatch[1]
    const rel = pkgMatch[2]
    if (existsSync(join(PACKAGES, slug, 'package.json'))) {
      changedPackages.add(slug)
      if (rel.startsWith('src/') || rel === 'client.js' || rel.startsWith('lib/client') || rel === 'package.json') {
        clientCheckPackages.add(slug)
      }
    }
  }

  if (LINT_ROOT_RE.test(file) && LINT_EXT_RE.test(file) && existsSync(join(ROOT, file))) {
    lintFiles.push(file)
  }
}

const sortedClientPackages = [...clientCheckPackages].toSorted()
const sortedChangedPackages = [...changedPackages].toSorted()

if (sortedClientPackages.length > 0) {
  const clientRes = await checkClientsForPackages(sortedClientPackages)
  if (!clientRes.ok) process.exit(1)
}

if (needFullLint) {
  if (!runCommand('pnpm', ['run', 'lint'])) process.exit(1)
} else if (lintFiles.length > 0) {
  const oxlintBin = join(ROOT, 'node_modules', '.bin', 'oxlint')
  if (!runCommand(oxlintBin, ['--deny-warnings', ...lintFiles])) process.exit(1)
}

if (needValidate) {
  if (!runCommand(process.execPath, ['scripts/validate.mjs'])) process.exit(1)
}

if (needFullTests) {
  if (!runCommand('pnpm', ['run', 'test'])) process.exit(1)
} else if (sortedChangedPackages.length > 0) {
  const testFiles = collectTestsForPackages(sortedChangedPackages)
  if (testFiles.length > 0) {
    if (!runCommand(process.execPath, ['--test', ...testFiles])) process.exit(1)
  }
}

const elapsedMs = Date.now() - startedAt
const scopeSummary = [
  `${changedFiles.length} file(s)`,
  sortedChangedPackages.length > 0 ? `${sortedChangedPackages.length} pkg(s): ${sortedChangedPackages.join(', ')}` : null,
].filter(Boolean).join(' | ')
console.log(`✔ check:changed passed in ${elapsedMs}ms (${scopeSummary})`)
if (needDocsTypecheckHint) {
  console.log('ℹ apps/docs TS files changed; also run pnpm run docs:typecheck before finishing')
}
