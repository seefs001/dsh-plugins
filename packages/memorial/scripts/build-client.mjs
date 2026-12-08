import { build, transform } from 'esbuild'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EDITOR_CSS } from '../src/editor-styles.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const PKG_ID = 'dsh-memorial'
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
  metafile: true,
  write: false,
}

async function minifyClientSource(relSrc) {
  const srcText = await readFile(join(root, relSrc), 'utf8')
  const res = await transform(srcText, {
    loader: 'js',
    minify: true,
    target: 'es2022',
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

const [clientJs, pageJs, boardJs, diffJs, editorResult, exportResult] = await Promise.all([
  minifyClientSource('src/client.js'),
  minifyClientSource('src/client.page.js'),
  minifyClientSource('src/client.board.js'),
  minifyClientSource('src/client.diff.js'),
  build({ ...sharedBundleOpts, legalComments: 'eof', entryPoints: ['src/client.editor.js'] }),
  build({ ...sharedBundleOpts, legalComments: 'none', entryPoints: ['src/client.export.js'] }),
])

for (const meta of [editorResult.metafile, exportResult.metafile]) {
  for (const output of Object.values(meta.outputs)) {
    for (const entry of output.imports) {
      if (entry.external && !ALLOWED_EXTERNALS.has(entry.path)) {
        throw new Error(`Unexpected client runtime import: ${entry.path}`)
      }
    }
  }
}

const editorChunk = `window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.editor.js',
  factory(require) {
    const module = { exports: {} }
${editorResult.outputFiles[0].text}
    return module.exports
  },
  meta: () => ({
    stylesheets: {
      'client.editor.css': { text: () => ${JSON.stringify(EDITOR_CSS)} },
    },
  }),
})
`

const exportChunk = `window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.export.js',
  factory(require) {
    const module = { exports: {} }
${exportResult.outputFiles[0].text}
    return module.exports
  },
})
`

const licenses = new Map()
for (const meta of [editorResult.metafile, exportResult.metafile]) {
  for (const input of Object.keys(meta.inputs)) {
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
}

const licenseText = `${[...licenses].toSorted(([a], [b]) => a.localeCompare(b)).map(([, text]) => text).join('\n\n---\n\n')}\n`

const chunkOutputs = [
  ['client.js', clientJs],
  ['client.page.js', pageJs],
  ['client.board.js', boardJs],
  ['client.diff.js', diffJs],
  ['client.editor.js', editorChunk],
  ['client.export.js', exportChunk],
]

for (const [name, code] of chunkOutputs) validateChunkOutput(name, code)

const outputs = [
  ['lib/THIRD_PARTY_LICENSES.txt', licenseText],
  ...chunkOutputs.map(([name, code]) => [`lib/${name}`, code]),
]

if (CHECK_ONLY) {
  const stale = []
  for (const [rel, expected] of outputs) {
    let current = null
    try { current = await readFile(join(root, rel), 'utf8') }
    catch (error) { if (error.code !== 'ENOENT') throw error }
    if (current !== expected) stale.push(`memorial/${rel}`)
  }
  if (stale.length > 0) {
    console.error(`✖ ${stale.length} memorial built file(s) out of sync with src/ (run pnpm --filter dsh-memorial build):`)
    for (const item of stale) console.error(`  - ${item}`)
    process.exit(1)
  }
  console.log('✔ memorial built client files match src/')
} else {
  for (const [rel, expected] of outputs) {
    await writeFile(join(root, rel), expected)
  }
  const summary = chunkOutputs
    .map(([name, code]) => `${name} ${(Buffer.byteLength(code) / 1024).toFixed(1)}K`)
    .join(', ')
  console.log(`Built memorial client chunks: ${summary}; ${licenses.size} dependency licenses.`)
}
