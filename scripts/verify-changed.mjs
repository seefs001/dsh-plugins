#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import zlib from 'node:zlib'
import { transform } from '../packages/canvas/node_modules/esbuild/lib/main.js'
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

function parseArgs(argv) {
  const pkgs = []
  let checkOnly = false
  let noBuild = false
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--check-only' || arg === '--check') {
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
  return { pkgs: [...new Set(pkgs)], checkOnly, noBuild }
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
  const localBin = join(ROOT, 'node_modules', '.bin', 'oxlint')
  const bin = existsSync(localBin) ? localBin : 'npx'
  const baseArgs = existsSync(localBin) ? [] : ['oxlint']
  const targets = dirs.map(dir => join('packages', dir))
  const res = spawnSync(bin, [...baseArgs, '--deny-warnings', ...targets], {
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
    ok: targetErrors.length === 0,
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
  const targets = opts.pkgs.length > 0 ? opts.pkgs : discoverChangedClientPackages()
  if (targets.length === 0) {
    console.log('No modified packages/*/src/client*.js found. Pass --pkg <name> to verify a specific package.')
    return
  }

  for (const dir of targets) {
    if (!existsSync(join(PACKAGES, dir, 'package.json'))) {
      throw new Error(`Unknown package "${dir}" (expected packages/${dir}/package.json)`)
    }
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
