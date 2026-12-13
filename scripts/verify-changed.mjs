#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import zlib from 'node:zlib'
import {
  CLIENT_SIZE_BUDGETS,
  CLIENT_SRC_RE,
  CUSTOM_CLIENT_BUILDS,
  DEFAULT_CLIENT_MAX_BYTES,
  PACKAGES,
  ROOT,
  smokeCheckClientAsyncChunks,
  smokeCheckClientBundle,
  validateClientBundleHeader,
} from './dsh-contract.mjs'

const oxlint = join(ROOT, 'node_modules', '.bin', 'oxlint')
const defaultBuilder = join(PACKAGES, 'canvas')

function preflight(targets, noBuild) {
  const errors = []
  const dependencies = new Map()
  const lockPath = join(ROOT, 'pnpm-lock.yaml')
  const lock = existsSync(lockPath) ? readFileSync(lockPath, 'utf8').replaceAll('\r\n', '\n') : ''
  if (!lock) errors.push('missing or empty pnpm-lock.yaml')
  const add = (dir, name) => dependencies.set(join(dir, 'node_modules', name), { dir, name })
  add(ROOT, 'oxlint')
  for (const target of targets) {
    const dir = join(PACKAGES, target)
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
      if (name !== 'esbuild') add(dir, name)
    }
    if (noBuild || !pkg.dsh?.client) continue
    const script = CUSTOM_CLIENT_BUILDS.get(target)
    if (script && !existsSync(script)) {
      errors.push(`missing ${relative(ROOT, script)}`)
      continue
    }
    if (!script) {
      add(defaultBuilder, 'esbuild')
      continue
    }
    const entry = readFileSync(script, 'utf8').match(/from ['"](?:esbuild|([^'"]+)\/node_modules\/esbuild\/lib\/main\.js)['"]/)
    if (!entry) errors.push(`cannot resolve esbuild entry in ${relative(ROOT, script)}`)
    else add(entry[1] ? join(dirname(script), entry[1]) : dir, 'esbuild')
  }

  for (const [base, { dir, name }] of dependencies) {
    const importer = relative(ROOT, dir).replaceAll('\\', '/') || '.'
    const block = lock.split(`\n  ${importer}:\n`)[1]?.split(/\n  \S/)[0]
    const key = name.startsWith('@') ? `'${name}'` : name
    const version = block?.split(`\n      ${key}:\n`)[1]?.match(/^        specifier: [^\n]+\n        version: ([^\s(]+)/)?.[1]
    const manifest = join(base, 'package.json')
    if (!existsSync(manifest)) {
      errors.push(`missing ${relative(ROOT, manifest)}`)
      continue
    }
    const installed = JSON.parse(readFileSync(manifest, 'utf8')).version
    if (!version || version !== installed) errors.push(`${importer}: ${name} ${installed}, pnpm-lock.yaml expects ${version ?? 'a locked version'}`)
    if (name !== 'oxlint' && name !== 'esbuild') continue
    if (name === 'esbuild' && !existsSync(join(base, 'lib/main.js'))) errors.push(`missing ${relative(ROOT, base)}/lib/main.js`)
    const bin = name === 'oxlint' ? oxlint : join(base, 'bin/esbuild')
    const res = spawnSync(bin, ['--version'], { cwd: ROOT, encoding: 'utf8', timeout: 5000 })
    if (res.status !== 0 || res.stdout.trim().replace(/^Version:\s*/, '') !== installed) {
      errors.push(`${relative(ROOT, bin)} --version failed (expected ${installed}): ${res.error?.code || res.stderr.trim() || res.stdout.trim()}`)
    }
  }
  if (errors.length) throw new Error(`Worktree preflight blocked:\n  ${errors.join('\n  ')}\nNo dependencies installed. Restore local dependencies with approval before retrying.`)
}

function parseArgs(argv) {
  const pkgs = []
  let preflightOnly = false
  let checkOnly = false
  let noBuild = false
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--preflight') {
      preflightOnly = true
    } else if (arg === '--check-only' || arg === '--check') {
      checkOnly = true
    } else if (arg === '--no-build') {
      noBuild = true
    } else if (arg === '--pkg') {
      const next = argv[++i]
      if (!next) throw new Error('--pkg requires a package name')
      for (const item of next.split(',')) {
        const trimmed = item.trim()
        if (trimmed) pkgs.push(trimmed)
      }
    } else if (arg.startsWith('--pkg=')) {
      for (const item of arg.slice('--pkg='.length).split(',')) {
        const trimmed = item.trim()
        if (trimmed) pkgs.push(trimmed)
      }
    } else if (!arg.startsWith('-')) {
      pkgs.push(arg.trim())
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }
  return { pkgs: [...new Set(pkgs)], checkOnly, noBuild, preflightOnly }
}

function discoverChangedClientPackages() {
  const res = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  if (res.status !== 0) {
    throw new Error(`git status failed: ${(res.stderr || res.stdout || '').trim()}`)
  }
  const found = new Set()
  for (const rawLine of res.stdout.split(/\r?\n/)) {
    if (rawLine.length < 4) continue
    let rel = rawLine.slice(3).trim()
    const arrow = rel.indexOf(' -> ')
    if (arrow >= 0) rel = rel.slice(arrow + 4)
    if (rel.startsWith('"') && rel.endsWith('"')) rel = rel.slice(1, -1)
    const match = /^packages\/([^/]+)\/src\/(client(?:\.[A-Za-z0-9][A-Za-z0-9._-]*)?\.js)$/.exec(rel)
    if (match) found.add(match[1])
  }
  return [...found].toSorted()
}

function resolveOutPath(pkgDir, pkg, fileName) {
  const clientExport = pkg.exports?.['./client']
  if (!clientExport) throw new Error(`${pkg.name}: missing exports["./client"]`)
  return join(dirname(join(pkgDir, clientExport)), fileName)
}

async function buildOrCheckPackage(dir, { checkOnly, noBuild }) {
  const pkgDir = join(PACKAGES, dir)
  const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
  const built = []
  const errors = []

  if (!pkg.dsh?.client) {
    return { pkg, built, errors }
  }

  const customScript = CUSTOM_CLIENT_BUILDS.get(dir)
  if (customScript) {
    if (!noBuild) {
      const args = checkOnly ? [customScript, '--check'] : [customScript]
      const res = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' })
      if (res.status !== 0) {
        errors.push(`custom client build failed:\n${(res.stderr || res.stdout || '').trim()}`)
      }
    }
    const clientPath = join(pkgDir, pkg.exports['./client'])
    const outDir = dirname(clientPath)
    for (const fileName of readdirSync(outDir).toSorted()) {
      if (!CLIENT_SRC_RE.test(fileName)) continue
      const fullPath = join(outDir, fileName)
      const buf = readFileSync(fullPath)
      const gz = zlib.gzipSync(buf, { level: 1 }).length
      built.push({ fileName, outPath: fullPath, bytes: buf.length, gzBytes: gz, rebuilt: false })
    }
  } else {
    const srcDir = join(pkgDir, 'src')
    const sources = existsSync(srcDir)
      ? readdirSync(srcDir).toSorted().filter(name => CLIENT_SRC_RE.test(name))
      : []
    for (const fileName of sources) {
      const srcPath = join(srcDir, fileName)
      const srcText = readFileSync(srcPath, 'utf8')
      const outPath = resolveOutPath(pkgDir, pkg, fileName)
      let outText = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null
      let rebuilt = false

      if (!noBuild) {
        const { transform } = await import(pathToFileURL(join(defaultBuilder, 'node_modules/esbuild/lib/main.js')))
        const result = await transform(srcText, {
          loader: 'js',
          minify: true,
          target: 'es2022',
          legalComments: 'none',
        })
        const expected = `${result.code.trimEnd()}\n`
        validateClientBundleHeader(pkg.name, fileName, expected)
        if (checkOnly) {
          if (outText !== expected) {
            errors.push(`${dir}/${fileName} is stale compared to src/${fileName}`)
          }
        } else if (outText !== expected) {
          mkdirSync(dirname(outPath), { recursive: true })
          writeFileSync(outPath, expected, 'utf8')
          outText = expected
          rebuilt = true
        }
      }

      if (!existsSync(outPath)) {
        errors.push(`missing built bundle ${outPath.slice(ROOT.length)}`)
        continue
      }
      const buf = Buffer.from(outText ?? readFileSync(outPath, 'utf8'), 'utf8')
      const gz = zlib.gzipSync(buf, { level: 1 }).length
      built.push({ fileName, outPath, bytes: buf.length, gzBytes: gz, rebuilt })
    }
  }

  const entryPath = join(pkgDir, pkg.exports['./client'])
  if (existsSync(entryPath)) {
    const bytes = statSync(entryPath).size
    const budget = CLIENT_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_MAX_BYTES
    if (bytes > budget) {
      errors.push(`${pkg.exports['./client']} is ${(bytes / 1024).toFixed(1)} KiB, exceeding ${(budget / 1024).toFixed(0)} KiB budget`)
    }
  }

  return { pkg, built, errors }
}

function runOxlint(dirs) {
  const targets = dirs.map(dir => join('packages', dir))
  const res = spawnSync(oxlint, ['--deny-warnings', ...targets], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  return {
    ok: res.status === 0,
    output: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim(),
  }
}

function runValidate(targetDirs) {
  const res = spawnSync(process.execPath, [join(ROOT, 'scripts', 'validate.mjs')], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  const output = `${res.stdout ?? ''}${res.stderr ?? ''}`.trim()
  if (res.status === 0) return { ok: true, targetFailed: false, output }
  const targetPrefixes = targetDirs.map(dir => `packages/${dir}`)
  const errorLines = output.split(/\r?\n/).filter(line => line.startsWith('✖ '))
  const targetErrors = errorLines.filter(line => targetPrefixes.some(prefix => line.includes(prefix)))
  return {
    ok: errorLines.length > 0 && targetErrors.length === 0,
    targetFailed: targetErrors.length > 0,
    unrelatedCount: errorLines.length - targetErrors.length,
    output,
  }
}

function runPackageTests(dir) {
  const testDir = join(PACKAGES, dir, 'test')
  if (!existsSync(testDir)) return { skipped: true, ok: true, files: 0, output: '' }
  const files = readdirSync(testDir)
    .toSorted()
    .filter(name => name.endsWith('.test.js'))
    .map(name => join(testDir, name))
  if (files.length === 0) return { skipped: true, ok: true, files: 0, output: '' }
  const res = spawnSync(process.execPath, ['--test', ...files], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  return {
    skipped: false,
    ok: res.status === 0,
    files: files.length,
    output: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim(),
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const targets = opts.pkgs.length || opts.preflightOnly ? opts.pkgs : discoverChangedClientPackages()

  for (const dir of targets) {
    if (!existsSync(join(PACKAGES, dir, 'package.json'))) {
      throw new Error(`Unknown package "${dir}" (expected packages/${dir}/package.json)`)
    }
  }

  const scope = targets.length ? targets : readdirSync(PACKAGES).filter(dir => existsSync(join(PACKAGES, dir, 'package.json')))
  preflight(scope, opts.noBuild)
  console.log(`Worktree preflight passed for ${scope.length} package(s)`)
  if (opts.preflightOnly) return
  if (!targets.length) {
    console.log('No modified packages/*/src/client*.js found. Pass --pkg <name> to verify a specific package.')
    return
  }

  let failed = false
  console.log(`Verifying ${targets.length} package(s): ${targets.join(', ')}\n`)

  for (const dir of targets) {
    const pkgDir = join(PACKAGES, dir)
    console.log(`[${dir}]`)
    const { pkg, built, errors } = await buildOrCheckPackage(dir, opts)
    for (const item of built) {
      const budget = item.fileName === 'client.js'
        ? ` / ${((CLIENT_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_MAX_BYTES) / 1024).toFixed(0)} KiB`
        : ''
      const tag = item.rebuilt ? 'rebuilt' : 'fresh'
      console.log(
        `  bundle  ${item.fileName.padEnd(22)} ${(item.bytes / 1024).toFixed(1).padStart(6)} KiB${budget}`
        + ` (gz1 ${(item.gzBytes / 1024).toFixed(1)} KiB) [${tag}]`,
      )
    }
    if (errors.length > 0) {
      failed = true
      for (const err of errors) console.error(`  ✖ build: ${err}`)
    }

    if (pkg.dsh?.client && errors.length === 0) {
      const entryPath = join(pkgDir, pkg.exports['./client'])
      const lazyChunks = built.filter(item => item.fileName !== 'client.js')
      try {
        const stats = smokeCheckClientBundle(pkg, entryPath, lazyChunks)
        const asyncStats = lazyChunks.length > 0
          ? await smokeCheckClientAsyncChunks(pkg, entryPath, lazyChunks)
          : null
        const asyncInfo = asyncStats
          ? `, asyncRoots=${asyncStats.rootsMounted}, asyncChunks=${asyncStats.asyncChunksLoaded}`
          : ''
        console.log(
          `  smoke   ✔ apply(ctx) ok | slots=${stats.slots}, labels=${stats.labels}, commands=${stats.commands},`
          + ` stylesheets=${stats.stylesheets}, primitives=${stats.primitives}, chunks=${stats.chunksLoaded}${asyncInfo}`,
        )
      } catch (error) {
        failed = true
        console.error(`  ✖ smoke: ${error instanceof Error ? error.message : String(error)}`)
      }
    }

    const testRes = runPackageTests(dir)
    if (testRes.skipped) {
      console.log('  test    - no test/*.test.js files')
    } else if (testRes.ok) {
      console.log(`  test    ✔ ${testRes.files} test file(s) passed`)
    } else {
      failed = true
      console.error(`  ✖ test failed:\n${testRes.output}`)
    }
  }

  console.log('\n[oxlint]')
  const lintRes = runOxlint(targets)
  if (lintRes.ok) {
    console.log(`  ✔ oxlint --deny-warnings passed for ${targets.join(', ')}`)
  } else {
    failed = true
    console.error(`  ✖ oxlint failed:\n${lintRes.output}`)
  }

  console.log('\n[validate]')
  const valRes = runValidate(targets)
  if (valRes.ok && !valRes.unrelatedCount) {
    console.log(`  ${valRes.output}`)
  } else if (valRes.ok) {
    console.log(`  ⚠ validate.mjs passed for target package(s), with ${valRes.unrelatedCount} unrelated repo issue(s)`)
  } else {
    failed = true
    console.error(`  ✖ validate.mjs failed:\n${valRes.output}`)
  }

  console.log('\nNote: Node smoke checks verify bundle syntax, primitive exports, inject guards, apply(ctx), and slot metadata.')
  console.log('Browser visual rendering and live DOM interaction still require user-approved plugin reload and browser inspection.')

  if (failed) process.exit(1)
}

main().catch(error => {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})
