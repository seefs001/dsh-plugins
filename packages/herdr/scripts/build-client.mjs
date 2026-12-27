import { build, transform } from 'esbuild'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const PKG_ID = 'dsh-herdr'
const CHECK_ONLY = process.argv.includes('--check')
const ALLOWED_EXTERNALS = new Set(['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'])
const CLIENT_BUDGET_BYTES = 64 * 1024

const sharedBundleOpts = {
  absWorkingDir: root,
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  external: [...ALLOWED_EXTERNALS],
  define: { 'process.env.NODE_ENV': '"production"' },
  minify: true,
  charset: 'utf8',
  metafile: true,
  write: false,
}

async function minifyClientSource(relSrc) {
  const srcText = await readFile(join(root, relSrc), 'utf8')
  const res = await transform(srcText, {
    loader: 'js',
    minify: true,
    target: 'es2022',
    charset: 'utf8',
    legalComments: 'none',
  })
  return `${res.code.trimEnd()}\n`
}

function validateChunkOutput(fileName, code) {
  const idMatch = /__ModuleLoader__\.load\(\{\s*id:\s*['"]([^'"]+)['"]/.exec(code)
  if (idMatch?.[1] !== PKG_ID) {
    throw new Error(`${fileName}: built bundle id "${idMatch?.[1]}" does not match "${PKG_ID}"`)
  }
  if (fileName !== 'client.js') {
    const chunkMatch = /chunk:\s*['"]([^'"]+)['"]/.exec(code)
    if (chunkMatch?.[1] !== fileName) {
      throw new Error(`${fileName}: built chunk "${chunkMatch?.[1]}" does not match "${fileName}"`)
    }
  } else if (Buffer.byteLength(code) > CLIENT_BUDGET_BYTES) {
    throw new Error(`lib/client.js is ${(Buffer.byteLength(code) / 1024).toFixed(1)} KiB, exceeding 64 KiB budget`)
  }
}

const xtermCssPath = join(root, 'node_modules', '@xterm', 'xterm', 'css', 'xterm.css')
const [clientJs, stageJs, xtermResult, rawXtermCss] = await Promise.all([
  minifyClientSource('src/client.js'),
  minifyClientSource('src/client.stage.js'),
  build({ ...sharedBundleOpts, legalComments: 'eof', entryPoints: ['src/client.xterm.js'] }),
  readFile(xtermCssPath, 'utf8'),
])

for (const output of Object.values(xtermResult.metafile.outputs)) {
  for (const entry of output.imports) {
    if (entry.external && !ALLOWED_EXTERNALS.has(entry.path)) {
      throw new Error(`Unexpected client runtime import: ${entry.path}`)
    }
  }
}

const xtermSurfaceCss = `${rawXtermCss.trim()}
.hrd-xterm-host{position:relative;display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;overflow:hidden;padding:8px 12px;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.hrd-xterm-mount{position:relative;flex:1 1 0;min-height:0;min-width:0;width:100%;height:100%;padding:0;border:0;overflow:hidden;box-sizing:border-box}
.hrd-xterm-mount.hrd-xterm-scroll-x{overflow-x:auto}
.hrd-xterm-host .xterm{height:100%;background:var(--dsw-alias-bg-base)}
.hrd-xterm-host .xterm-viewport{background-color:var(--dsw-alias-bg-base)!important;scrollbar-color:var(--dsw-alias-scrollbar-bg-l2) transparent}
.hrd-xterm-host .xterm-scrollable-element>.shadow{display:none}
.hrd-xterm-host .xterm-cursor{opacity:1}
.hrd-xterm-host .xterm .xterm-rows .xterm-cursor.xterm-cursor-block{background-color:var(--hrd-terminal-cursor);color:var(--hrd-terminal-cursor-accent)}
.hrd-xterm-host .xterm .xterm-rows .xterm-cursor.xterm-cursor-block:not(.xterm-cursor-blink){background-color:var(--hrd-terminal-cursor)!important;color:var(--hrd-terminal-cursor-accent)!important}
.hrd-xterm-host .xterm .xterm-rows .xterm-cursor.xterm-cursor-outline{outline-color:var(--hrd-terminal-cursor)}
.hrd-xterm-host .xterm .xterm-rows .xterm-cursor.xterm-cursor-bar{box-shadow:1px 0 0 var(--hrd-terminal-cursor) inset}
.hrd-xterm-host .xterm .xterm-rows .xterm-cursor.xterm-cursor-underline{border-bottom-color:var(--hrd-terminal-cursor)}
.hrd-xterm-host .xterm .xterm-rows.xterm-focus .xterm-cursor.xterm-cursor-block.xterm-cursor-blink{animation:hrd-cursor-blink 1s step-end infinite}
@keyframes hrd-cursor-blink{0%{background-color:var(--hrd-terminal-cursor);color:var(--hrd-terminal-cursor-accent)}50%{background-color:var(--hrd-terminal-cursor-cell-bg);color:var(--hrd-terminal-cursor-cell-fg)}}`

const xtermChunk = `window.__ModuleLoader__.load({
  id: 'dsh-herdr',
  chunk: 'client.xterm.js',
  factory(require) {
    const module = { exports: {} }
${xtermResult.outputFiles[0].text}
    return module.exports
  },
  meta: () => ({
    stylesheets: {
      'client.xterm.css': { text: () => ${JSON.stringify(xtermSurfaceCss)} },
    },
  }),
})
`

const licenses = new Map()
for (const input of Object.keys(xtermResult.metafile.inputs)) {
  if (!input.includes('node_modules/')) continue
  let dir = dirname(resolve(root, input))
  while (dir !== dirname(dir)) {
    let pkg
    try { pkg = JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')) }
    catch (error) { if (error.code !== 'ENOENT') throw error }
    if (pkg) {
      if (!licenses.has(pkg.name)) {
        const license = (await readdir(dir)).find(name => /^licen[cs]e(?:[.-].*)?$/i.test(name))
        const text = license ? await readFile(join(dir, license), 'utf8') : `License: ${pkg.license}`
        licenses.set(pkg.name, `${pkg.name}@${pkg.version}\n${text.trim()}`)
      }
      break
    }
    dir = dirname(dir)
  }
}

const licenseText = `${[...licenses].toSorted(([a], [b]) => a.localeCompare(b)).map(([, text]) => text).join('\n\n---\n\n')}\n`

const chunkOutputs = [
  ['client.js', clientJs],
  ['client.stage.js', stageJs],
  ['client.xterm.js', xtermChunk],
]

for (const [name, code] of chunkOutputs) validateChunkOutput(name, code)

const outputs = [
  ['lib/THIRD_PARTY_LICENSES.txt', licenseText],
  ...chunkOutputs.map(([name, code]) => [`lib/${name}`, code]),
]

const stale = []
for (const [relPath, next] of outputs) {
  const fullPath = join(root, relPath)
  let current = null
  try { current = await readFile(fullPath, 'utf8') }
  catch (error) { if (error.code !== 'ENOENT') throw error }
  if (current !== next) {
    if (CHECK_ONLY) stale.push(relPath)
    else {
      await mkdir(dirname(fullPath), { recursive: true })
      await writeFile(fullPath, next, 'utf8')
    }
  }
}

if (CHECK_ONLY && stale.length > 0) {
  console.error(`stale generated files in packages/herdr: ${stale.join(', ')} (run pnpm run build:clients)`)
  process.exit(1)
}
if (CHECK_ONLY) {
  console.log('✔ herdr built client files match src/')
} else {
  const sizes = chunkOutputs.map(([name, code]) => `${name} ${(Buffer.byteLength(code) / 1024).toFixed(1)}K`).join(', ')
  console.log(`Built herdr client chunks: ${sizes}; ${licenses.size} dependency licenses.`)
}
