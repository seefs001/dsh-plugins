import { build, transform } from 'esbuild'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOARD_CSS } from '../src/board/client.styles.js'
import { EDITOR_CSS } from '../src/editor-styles.js'
import { DETAIL_CSS } from '../src/detail/styles.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const PKG_ID = 'dsh-task-board'
const CHECK_ONLY = process.argv.includes('--check')
const ALLOWED_EXTERNALS = new Set(['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'])
const BOARD_EXTERNALS = new Set([
  ...ALLOWED_EXTERNALS,
  'react-dom',
  '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-ui-dockkit',
])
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

const [clientJs, boardResult, inlineJs, routinesJs, manageJs, editorResult, detailResult] = await Promise.all([
  minifyClientSource('src/client.js'),
  build({ ...sharedBundleOpts, external: [...BOARD_EXTERNALS], legalComments: 'none', entryPoints: ['src/client.board.js'] }),
  minifyClientSource('src/client.inline.js'),
  minifyClientSource('src/client.routines.js'),
  minifyClientSource('src/client.manage.js'),
  build({ ...sharedBundleOpts, legalComments: 'eof', entryPoints: ['src/client.editor.js'] }),
  build({ ...sharedBundleOpts, legalComments: 'none', entryPoints: ['src/detail/index.js'] }),
])

for (const [res, allowed] of [[boardResult, BOARD_EXTERNALS], [editorResult, ALLOWED_EXTERNALS], [detailResult, ALLOWED_EXTERNALS]]) {
  for (const output of Object.values(res.metafile.outputs)) {
    for (const entry of output.imports) {
      if (entry.external && !allowed.has(entry.path)) {
        throw new Error(`Unexpected client runtime import: ${entry.path}`)
      }
    }
  }
}

const boardJs = `window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.board.js',
  factory(require) {
    const module = { exports: {} }
    const exports = module.exports
${boardResult.outputFiles[0].text}
    return module.exports
  },
  meta: () => ({
    stylesheets: {
      'client.board.css': { text: () => ${JSON.stringify(BOARD_CSS)} },
    },
  }),
})
`

const editorChunk = `window.__ModuleLoader__.load({
  id: 'dsh-task-board',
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

const detailChunk = `window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.detail.js',
  factory(require) {
    const module = { exports: {} }
${detailResult.outputFiles[0].text}
    return module.exports
  },
  meta: () => ({
    stylesheets: {
      'client.detail.css': { text: () => ${JSON.stringify(DETAIL_CSS)} },
    },
  }),
})
`

const licenses = new Map()
for (const input of Object.keys(editorResult.metafile.inputs)) {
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
  ['client.board.js', boardJs],
  ['client.inline.js', inlineJs],
  ['client.routines.js', routinesJs],
  ['client.manage.js', manageJs],
  ['client.editor.js', editorChunk],
  ['client.detail.js', detailChunk],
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
    if (current !== expected) stale.push(`task-board/${rel}`)
  }
  if (stale.length > 0) {
    console.error(`✖ ${stale.length} task-board built file(s) out of sync with src/ (run pnpm --filter dsh-task-board build):`)
    for (const item of stale) console.error(`  - ${item}`)
    process.exit(1)
  }
  console.log('✔ task-board built client files match src/')
} else {
  for (const [rel, expected] of outputs) {
    await writeFile(join(root, rel), expected)
  }
  const summary = chunkOutputs
    .map(([name, code]) => `${name} ${(Buffer.byteLength(code) / 1024).toFixed(1)}K`)
    .join(', ')
  console.log(`Built task-board client chunks: ${summary}; ${licenses.size} dependency licenses.`)
}
