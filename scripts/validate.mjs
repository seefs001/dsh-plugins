#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { LINT_ALLOWLISTS } from './oxlint-plugin.mjs'

const ROOT = new URL('..', import.meta.url).pathname
const PACKAGES = join(ROOT, 'packages')
const DOCS_PLUGINS = join(ROOT, 'apps', 'docs', 'content', 'docs', 'plugins')
const LOCALES = ['en', 'zh']
const REQUIRED = ['name', 'version', 'description', 'keywords', 'license', 'repository', 'type', 'exports', 'files', 'engines', 'dsh']
const EXPECTED_DSH_ENGINE = '>=0.2.3-alpha.3 <0.3.0'
const FORBIDDEN_PACKAGE_DOCS = ['DESIGN.md', 'ARCHITECTURE.md', 'PASEO-PARITY.md']
const LEGACY_TEXT = /\b(?:dsh[-_]inbox|llm-pi-ai\/model-defaults|dsh-tool-office|dsh-tool-executor-(?:native|ptc)|dsh-tool-cordis\/host)\b/
const DEFAULT_CLIENT_MAX_BYTES = 64 * 1024
const CLIENT_SIZE_BUDGETS = {
  'acp-workbench': 360 * 1024,
}
const LEGACY_MISSING_CLIENT_TEST = new Set([
  'ai-mascot',
  'auto-review-model',
  'bark-notify',
  'cheat-sheet',
  'diagram-preview',
  'github-panel',
  'message-actions',
  'message-edit',
  'pi-mcp',
  'prompt-shortcut',
  'quote-jump',
  'roles',
  'session-groups',
  'subagent-model',
  'title-model',
])

const errors = []
const fail = (scope, msg) => errors.push(`${scope}: ${msg}`)

function collectSourceFiles(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'test' || entry.name === 'generated') continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) collectSourceFiles(full, out)
    else if (/\.(?:m?[jt]s|jsx|tsx)$/.test(entry.name)) out.push(full)
  }
  return out
}

const packageDirs = readdirSync(PACKAGES).toSorted().filter(dir => existsSync(join(PACKAGES, dir, 'package.json')))
const siblingNames = new Set(packageDirs.map(dir => `dsh-${dir}`))
const slugs = []

for (const dir of packageDirs) {
  const base = join(PACKAGES, dir)
  const manifestPath = join(base, 'package.json')
  slugs.push(dir)
  const pkg = JSON.parse(readFileSync(manifestPath, 'utf8'))
  const id = `packages/${dir}`

  for (const field of REQUIRED) if (pkg[field] === undefined) fail(id, `missing "${field}"`)
  if (pkg.name !== `dsh-${dir}`) fail(id, `name "${pkg.name}" should be "dsh-${dir}"`)
  if (!/^\d+\.\d+\.\d+(-[\w.]+)?$/.test(pkg.version ?? '')) fail(id, `invalid version "${pkg.version}"`)
  if (!pkg.keywords?.includes('dsh-plugin')) fail(id, 'keywords must include "dsh-plugin"')
  if (pkg.repository?.directory !== id) fail(id, `repository.directory should be "${id}"`)
  if (pkg.type !== 'module') fail(id, 'type must be "module"')
  if (pkg.engines?.dsh !== EXPECTED_DSH_ENGINE) fail(id, `engines.dsh should be "${EXPECTED_DSH_ENGINE}"`)

  for (const depField of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    for (const dep of Object.keys(pkg[depField] ?? {})) {
      if (dep !== pkg.name && siblingNames.has(dep)) {
        fail(id, `${depField} must not depend on sibling plugin "${dep}" (keep zero cross-plugin hard dependencies)`)
      }
    }
  }

  for (const file of collectSourceFiles(base)) {
    const src = readFileSync(file, 'utf8')
    const importMatches = src.matchAll(/(?:\bfrom\s+|require\s*\(\s*|import\s*\(\s*)['"](dsh-[a-z0-9-]+)(?:\/[^'"]*)?['"]/g)
    for (const match of importMatches) {
      const target = match[1]
      if (target !== pkg.name && siblingNames.has(target)) {
        fail(file.slice(ROOT.length), `must not import sibling plugin "${target}" (use window.__DSH_*__ or loose coupling)`)
      }
    }
  }

  for (const forbidden of FORBIDDEN_PACKAGE_DOCS) {
    if (existsSync(join(base, forbidden))) fail(id, `remove internal design doc "${forbidden}"`)
  }
  for (const entry of pkg.files ?? []) {
    if (!existsSync(join(base, entry))) fail(id, `files entry "${entry}" does not exist`)
  }

  const readmePath = join(base, 'README.md')
  if (!existsSync(readmePath)) fail(id, 'README.md is missing')
  else {
    const legacy = LEGACY_TEXT.exec(readFileSync(readmePath, 'utf8'))
    if (legacy) fail(`${id}/README.md`, `remove legacy reference "${legacy[0]}"`)
  }

  for (const [key, target] of Object.entries(pkg.exports ?? {})) {
    if (typeof target !== 'string' || target.includes('*')) continue
    if (!existsSync(join(base, target))) fail(id, `export "${key}" -> ${target} does not exist`)
  }

  const patchRel = pkg.dsh?.bundle?.patch
  if (!patchRel || !existsSync(join(base, patchRel))) fail(id, 'dsh.bundle.patch is missing')
  else {
    const patch = readFileSync(join(base, patchRel), 'utf8')
    const names = [...patch.matchAll(/^\s+name:\s*['"]?([^'"\s#]+)/gm)].map(m => m[1])
    if (!names.includes(pkg.name)) fail(id, `${patchRel} inserts ${JSON.stringify(names)}, expected "${pkg.name}"`)
    const legacy = LEGACY_TEXT.exec(patch)
    if (legacy) fail(`${id}/${patchRel}`, `remove legacy reference "${legacy[0]}"`)
  }

  if (pkg.dsh?.client) {
    if (pkg.dsh.client.platform !== 'web') fail(id, 'dsh.client.platform must be "web"')
    if (pkg.dsh.client.immediately === true) fail(id, 'dsh.client.immediately must not be true (avoid blocking first paint)')
    const clientRel = pkg.exports?.['./client']
    if (!clientRel) fail(id, 'dsh.client is declared but "./client" is not exported')
    else if (existsSync(join(base, clientRel))) {
      const clientPath = join(base, clientRel)
      const src = readFileSync(clientPath, 'utf8')
      const m = /__ModuleLoader__\.load\(\{\s*id:\s*['"]([^'"]+)['"]/.exec(src)
      if (m?.[1] !== pkg.name) fail(id, `client bundle id "${m?.[1]}" should be "${pkg.name}"`)

      const bytes = statSync(clientPath).size
      const budget = CLIENT_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_MAX_BYTES
      if (bytes > budget) {
        fail(id, `${clientRel} is ${(bytes / 1024).toFixed(1)} KiB, exceeding ${(budget / 1024).toFixed(0)} KiB budget (lazy-load heavy chunks or consciously update CLIENT_SIZE_BUDGETS)`)
      }
      if (dir in CLIENT_SIZE_BUDGETS && bytes <= DEFAULT_CLIENT_MAX_BYTES) {
        fail(id, `${clientRel} is now ${(bytes / 1024).toFixed(1)} KiB (<= 64 KiB); remove "${dir}" from CLIENT_SIZE_BUDGETS`)
      }

      const srcDir = join(base, 'src')
      if (dir !== 'message-actions' && existsSync(srcDir)) {
        const outDir = join(clientPath, '..')
        for (const name of readdirSync(srcDir).toSorted()) {
          if (!/^client(?:\.[A-Za-z0-9][A-Za-z0-9._-]*)?\.js$/.test(name)) continue
          const builtChunkPath = join(outDir, name)
          if (!existsSync(builtChunkPath)) {
            fail(id, `src/${name} has no built output at ${builtChunkPath.slice(ROOT.length)} (run pnpm run build:clients)`)
            continue
          }
          if (name !== 'client.js') {
            const chunkSrc = readFileSync(builtChunkPath, 'utf8')
            const chunkId = /__ModuleLoader__\.load\(\{\s*id:\s*['"]([^'"]+)['"]/.exec(chunkSrc)?.[1]
            const chunkName = /chunk:\s*['"]([^'"]+)['"]/.exec(chunkSrc)?.[1]
            if (chunkId !== pkg.name) fail(id, `${name} bundle id "${chunkId}" should be "${pkg.name}"`)
            if (chunkName !== name) fail(id, `${name} chunk "${chunkName}" should be "${name}"`)
          }
        }
      }
    }

    const hasClientTest = existsSync(join(base, 'test', 'client.test.js'))
    if (!hasClientTest && !LEGACY_MISSING_CLIENT_TEST.has(dir)) {
      fail(id, 'dsh.client plugin must include test/client.test.js covering apply(ctx), slot labels, and initial render')
    }
    if (hasClientTest && LEGACY_MISSING_CLIENT_TEST.has(dir)) {
      fail(id, `test/client.test.js now exists; remove "${dir}" from LEGACY_MISSING_CLIENT_TEST`)
    }
  } else if (pkg.exports?.['./client']) fail(id, '"./client" is exported but dsh.client is not declared')

  const metas = {}
  for (const lang of LOCALES) {
    const file = join(base, 'locale', `${lang}.json`)
    if (!existsSync(file)) { fail(id, `locale/${lang}.json is missing`); continue }
    try {
      const raw = readFileSync(file, 'utf8')
      const legacy = LEGACY_TEXT.exec(raw)
      if (legacy) fail(`${id}/locale/${lang}.json`, `remove legacy reference "${legacy[0]}"`)
      const meta = JSON.parse(raw).meta
      if (!meta?.title || !meta?.description) fail(id, `locale/${lang}.json needs meta.title and meta.description`)
      metas[lang] = Object.keys(meta ?? {}).toSorted().join(',')
    } catch (error) { fail(id, `locale/${lang}.json: ${error.message}`) }
  }
  if (new Set(Object.values(metas)).size > 1) fail(id, 'locale meta keys differ between languages')

  if (!existsSync(join(base, pkg.icon ?? 'icon.svg'))) fail(id, 'icon is missing')
}

const slugSet = new Set(slugs)

for (const budgeted of Object.keys(CLIENT_SIZE_BUDGETS)) {
  if (!slugSet.has(budgeted)) fail('scripts/validate.mjs', `unknown package "${budgeted}" in CLIENT_SIZE_BUDGETS`)
}
for (const legacyPkg of LEGACY_MISSING_CLIENT_TEST) {
  if (!slugSet.has(legacyPkg)) fail('scripts/validate.mjs', `unknown package "${legacyPkg}" in LEGACY_MISSING_CLIENT_TEST`)
}

const ALLOWLIST_CHECKS = [
  ['ALLOWED_EVENTSOURCE_FILES', LINT_ALLOWLISTS.eventSource, /\bnew\s+EventSource\b/],
  ['ALLOWED_BODY_OBSERVER_FILES', LINT_ALLOWLISTS.bodyObserver, /\.observe\s*\(\s*document\.body\b/],
  ['ALLOWED_FULL_SESSION_LIST_FILES', LINT_ALLOWLISTS.fullSessionList, /\bsessions(?:\?\.|\.)list\b/],
]
for (const [listName, set, pattern] of ALLOWLIST_CHECKS) {
  for (const rel of set) {
    const full = join(ROOT, rel)
    if (!existsSync(full)) {
      fail('scripts/oxlint-plugin.mjs', `stale entry "${rel}" in ${listName} (file does not exist)`)
    } else if (!pattern.test(readFileSync(full, 'utf8'))) {
      fail('scripts/oxlint-plugin.mjs', `"${rel}" no longer uses the allowlisted pattern; remove it from ${listName}`)
    }
  }
}

const catalogSrc = readFileSync(join(ROOT, 'apps', 'docs', 'lib', 'plugins.ts'), 'utf8')
const catalogSlugs = [...catalogSrc.matchAll(/slug:\s*'([^']+)'/g)].map(m => m[1])
const catalogSet = new Set(catalogSlugs)
for (const slug of slugs) if (!catalogSet.has(slug)) fail('apps/docs/lib/plugins.ts', `missing entry for "${slug}"`)
for (const slug of catalogSlugs) if (!slugSet.has(slug)) fail('apps/docs/lib/plugins.ts', `unknown entry "${slug}"`)

const metaPages = JSON.parse(readFileSync(join(DOCS_PLUGINS, 'meta.json'), 'utf8')).pages
  .filter(entry => typeof entry === 'string' && !entry.startsWith('---') && entry !== 'index')
const metaSet = new Set(metaPages)
for (const slug of slugs) if (!metaSet.has(slug)) fail('apps/docs/content/docs/plugins/meta.json', `missing "${slug}"`)
for (const slug of metaPages) if (!slugSet.has(slug)) fail('apps/docs/content/docs/plugins/meta.json', `unknown "${slug}"`)

for (const file of readdirSync(DOCS_PLUGINS).toSorted()) {
  if (!file.endsWith('.mdx') || file === 'index.mdx') continue
  const slug = file.slice(0, -'.mdx'.length)
  if (!slugSet.has(slug)) fail(`apps/docs/content/docs/plugins/${file}`, 'orphan plugin doc')
}

for (const slug of slugs) {
  const mdxPath = join(DOCS_PLUGINS, `${slug}.mdx`)
  if (!existsSync(mdxPath)) { fail(`apps/docs/content/docs/plugins/${slug}.mdx`, 'missing doc page'); continue }
  const mdx = readFileSync(mdxPath, 'utf8')
  if (!mdx.includes(`<PluginFacts slug="${slug}" />`)) fail(`apps/docs/content/docs/plugins/${slug}.mdx`, 'missing <PluginFacts>')
  if (!mdx.includes(`<InstallCommand slug="${slug}" />`)) fail(`apps/docs/content/docs/plugins/${slug}.mdx`, 'missing <InstallCommand>')
  const legacy = LEGACY_TEXT.exec(mdx)
  if (legacy) fail(`apps/docs/content/docs/plugins/${slug}.mdx`, `remove legacy reference "${legacy[0]}"`)
}

for (const file of ['README.md', 'README.zh.md', 'apps/docs/content/docs/configuration.mdx', 'apps/docs/content/docs/compatibility.mdx']) {
  const content = readFileSync(join(ROOT, file), 'utf8')
  const legacy = LEGACY_TEXT.exec(content)
  if (legacy) fail(file, `remove legacy reference "${legacy[0]}"`)
  if (file === 'README.md' || file === 'README.zh.md') {
    const links = new Set(Array.from(content.matchAll(/\]\(packages\/([a-z0-9-]+)\)/g), match => match[1]))
    for (const slug of slugs) if (!links.has(slug)) fail(file, `missing catalog link for packages/${slug}`)
    for (const slug of links) if (!slugSet.has(slug)) fail(file, `remove catalog link to unknown package "${slug}"`)
  }
}

if (errors.length > 0) {
  for (const e of errors) console.error(`✖ ${e}`)
  process.exit(1)
}
console.log(`✔ all ${slugs.length} packages and docs valid`)
