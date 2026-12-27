import { build, transform } from '../../../packages/task-board/node_modules/esbuild/lib/main.js'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAGE_CSS } from '../src/page/styles.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const PKG_ID = 'dsh-event-router'
const CHECK_ONLY = process.argv.includes('--check')
const ALLOWED_EXTERNALS = new Set(['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'])
const CLIENT_BUDGET_BYTES = 18 * 1024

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
    throw new Error(`lib/client.js is ${(Buffer.byteLength(code) / 1024).toFixed(1)} KiB, exceeding 18 KiB budget`)
  }
}

const [clientJs, noticeJs, pageResult] = await Promise.all([
  minifyClientSource('src/client.js'),
  minifyClientSource('src/client.notice.js'),
  build({
    absWorkingDir: root,
    entryPoints: ['src/page/index.js'],
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    external: [...ALLOWED_EXTERNALS],
    define: { 'process.env.NODE_ENV': '"production"' },
    minify: true,
    charset: 'utf8',
    legalComments: 'none',
    metafile: true,
    write: false,
  }),
])

for (const output of Object.values(pageResult.metafile.outputs)) {
  for (const entry of output.imports) {
    if (entry.external && !ALLOWED_EXTERNALS.has(entry.path)) {
      throw new Error(`Unexpected client runtime import: ${entry.path}`)
    }
  }
}

const pageChunk = `window.__ModuleLoader__.load({
  id: 'dsh-event-router',
  chunk: 'client.page.js',
  factory(require) {
    const module = { exports: {} }
    const exports = module.exports
${pageResult.outputFiles[0].text}
    return module.exports
  },
  meta: () => ({
    stylesheets: {
      'event-router-page': { text: () => ${JSON.stringify(PAGE_CSS)} },
    },
  }),
})
`

const chunkOutputs = [
  ['client.js', clientJs],
  ['client.notice.js', noticeJs],
  ['client.page.js', pageChunk],
]

for (const [name, code] of chunkOutputs) validateChunkOutput(name, code)

const outputs = chunkOutputs.map(([name, code]) => [`lib/${name}`, code])
const stale = []

for (const [relPath, next] of outputs) {
  const fullPath = join(root, relPath)
  let current = null
  try { current = await readFile(fullPath, 'utf8') }
  catch (error) { if (error.code !== 'ENOENT') throw error }
  if (current !== next) {
    if (CHECK_ONLY) stale.push(`event-router/${relPath}`)
    else {
      await mkdir(dirname(fullPath), { recursive: true })
      await writeFile(fullPath, next, 'utf8')
    }
  }
}

if (CHECK_ONLY && stale.length > 0) {
  console.error(`✖ ${stale.length} event-router built file(s) out of sync with src/ (run node packages/event-router/scripts/build-client.mjs):`)
  for (const item of stale) console.error(`  - ${item}`)
  process.exit(1)
}

if (CHECK_ONLY) {
  console.log('✔ event-router built client files match src/')
} else {
  const summary = chunkOutputs
    .map(([name, code]) => `${name} ${(Buffer.byteLength(code) / 1024).toFixed(1)}K`)
    .join(', ')
  console.log(`Built event-router client chunks: ${summary}`)
}
