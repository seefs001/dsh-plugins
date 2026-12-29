#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import zlib from 'node:zlib'
import { transform } from '../packages/task-board/node_modules/esbuild/lib/main.js'
import { CLIENT_SRC_RE, CUSTOM_CLIENT_BUILDS, PACKAGES, ROOT, validateClientBundleHeader } from './dsh-contract.mjs'

const SKIP = new Set(CUSTOM_CLIENT_BUILDS.keys())
const CHECK_ONLY = process.argv.includes('--check')

function resolveOutPath(pkgDir, pkg, fileName) {
  const clientExport = pkg.exports?.['./client']
  if (!clientExport) throw new Error(`${pkg.name}: missing exports["./client"]`)
  const outDir = dirname(join(pkgDir, clientExport))
  return join(outDir, fileName)
}

function runCustomBuild(script) {
  const args = CHECK_ONLY ? [script, '--check'] : [script]
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] })
    const outChunks = []
    const errChunks = []
    child.stdout.on('data', chunk => outChunks.push(chunk))
    child.stderr.on('data', chunk => errChunks.push(chunk))
    child.on('error', reject)
    child.on('close', (code) => {
      resolve({
        status: code ?? 1,
        stdout: Buffer.concat(outChunks),
        stderr: Buffer.concat(errChunks),
      })
    })
  })
}

const customBuildsPromise = Promise.all([...CUSTOM_CLIENT_BUILDS.values()].map(runCustomBuild))

const dirs = readdirSync(PACKAGES).toSorted()
const tasks = []

for (const dir of dirs) {
  if (SKIP.has(dir)) continue
  const pkgDir = join(PACKAGES, dir)
  const srcDir = join(pkgDir, 'src')
  if (!existsSync(srcDir)) continue
  const sources = readdirSync(srcDir).toSorted().filter(name => CLIENT_SRC_RE.test(name))
  if (sources.length === 0) continue

  const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
  for (const fileName of sources) {
    const srcPath = join(srcDir, fileName)
    const srcText = readFileSync(srcPath, 'utf8')
    const outPath = resolveOutPath(pkgDir, pkg, fileName)
    tasks.push({ dir, pkgName: pkg.name, fileName, srcText, outPath })
  }
}

const [transformed, customResults] = await Promise.all([
  Promise.all(tasks.map(async (task) => {
    const result = await transform(task.srcText, {
      loader: 'js',
      minify: true,
      target: 'es2022',
      charset: 'utf8',
      legalComments: 'none',
    })
    const outText = `${result.code.trimEnd()}\n`
    validateClientBundleHeader(task.pkgName, task.fileName, outText)
    return outText
  })),
  customBuildsPromise,
])

let totalSrc = 0
let totalOut = 0
let totalSrcGz = 0
let totalOutGz = 0
const builtFiles = tasks.length
const staleFiles = []

for (let i = 0; i < tasks.length; i += 1) {
  const { dir, fileName, srcText, outPath } = tasks[i]
  const outText = transformed[i]
  if (CHECK_ONLY) {
    const current = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null
    if (current !== outText) staleFiles.push(`${dir}/${fileName}`)
    continue
  }
  mkdirSync(dirname(outPath), { recursive: true })
  writeFileSync(outPath, outText, 'utf8')

  const srcBuf = Buffer.from(srcText, 'utf8')
  const outBuf = Buffer.from(outText, 'utf8')
  const srcGz = zlib.gzipSync(srcBuf, { level: 1 }).length
  const outGz = zlib.gzipSync(outBuf, { level: 1 }).length
  totalSrc += srcBuf.length
  totalOut += outBuf.length
  totalSrcGz += srcGz
  totalOutGz += outGz
  console.log(
    `${`${dir}/${fileName}`.padEnd(36)} ${(srcBuf.length / 1024).toFixed(1).padStart(6)}K -> ${(outBuf.length / 1024).toFixed(1).padStart(6)}K`
    + `  (gz1 ${(srcGz / 1024).toFixed(1).padStart(5)}K -> ${(outGz / 1024).toFixed(1).padStart(5)}K)`,
  )
}

let customFailed = false
for (const res of customResults) {
  if (res.stdout.length > 0) process.stdout.write(res.stdout)
  if (res.stderr.length > 0) process.stderr.write(res.stderr)
  if (res.status !== 0) customFailed = true
}

if (CHECK_ONLY) {
  if (staleFiles.length > 0) {
    console.error(`✖ ${staleFiles.length} built client file(s) out of sync with src/client*.js (run pnpm run build:clients):`)
    for (const item of staleFiles) console.error(`  - ${item}`)
    process.exit(1)
  }
  if (customFailed) process.exit(1)
  console.log(`✔ ${builtFiles} built client files match src/client*.js`)
} else {
  if (customFailed) process.exit(1)
  console.log(
    `\nBuilt ${builtFiles} client files: ${(totalSrc / 1024).toFixed(1)}K -> ${(totalOut / 1024).toFixed(1)}K`
    + ` (-${(((totalSrc - totalOut) / Math.max(1, totalSrc)) * 100).toFixed(1)}%)`
    + ` | gz1 ${(totalSrcGz / 1024).toFixed(1)}K -> ${(totalOutGz / 1024).toFixed(1)}K`
    + ` (-${(((totalSrcGz - totalOutGz) / Math.max(1, totalSrcGz)) * 100).toFixed(1)}%)`,
  )
}
