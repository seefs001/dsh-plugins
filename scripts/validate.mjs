#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import {
  CLIENT_SIZE_BUDGETS,
  CLIENT_SRC_RE,
  CLIENT_TOTAL_SIZE_BUDGETS,
  CROSS_PLUGIN_BUSES,
  CUSTOM_CLIENT_BUILDS,
  DEFAULT_CLIENT_MAX_BYTES,
  DEFAULT_CLIENT_TOTAL_MAX_BYTES,
  DEFAULT_SOURCE_MAX_LINES,
  PACKAGES,
  ROOT,
  SOURCE_LINE_BUDGETS,
  formatClientBudgetOverage,
  smokeCheckClientAsyncChunks,
  smokeCheckClientBundle,
} from './dsh-contract.mjs'
import { LINT_ALLOWLISTS } from './oxlint-plugin.mjs'

const DOCS_PLUGINS = join(ROOT, 'apps', 'docs', 'content', 'docs', 'plugins')
const LOCALES = ['en', 'zh']
const REQUIRED = ['name', 'version', 'description', 'keywords', 'license', 'repository', 'type', 'exports', 'files', 'engines', 'dsh']
const EXPECTED_DSH_ENGINE = '>=0.4.0-alpha.2'
const FORBIDDEN_PACKAGE_DOCS = ['DESIGN.md', 'ARCHITECTURE.md', 'PASEO-PARITY.md']
const LEGACY_TEXT = /\b(?:dsh[-_]inbox|llm-pi-ai\/model-defaults|dsh-tool-office|dsh-tool-executor-(?:native|ptc)|dsh-tool-cordis\/host)\b/
const LEGACY_MISSING_CLIENT_TEST = new Set([
  'ai-mascot',
  'auto-review-model',
  'bark-notify',
  'cheat-sheet',
  'diagram-preview',
  'event-router',
  'github-panel',
  'message-actions',
  'message-edit',
  'pi-mcp',
  'prompt-shortcut',
  'quote-jump',
  'roles',
  'session-groups',
  'subagent-model',
])
const DSH_FS_CANONICAL_FNS = [
  'getDshHomeDir',
  'expandTildePath',
  'isWithinDir',
  'safePathSegment',
  'hasNulByte',
  'canonicalizeNearest',
  'assertRealpathWithin',
  'sha256',
  'writeFileAtomic',
  'fallbackRepoRoot',
  'worktreeIdentity',
  'refreshMainRepoRoot',
  'peekMainRepoRoot',
  'resolveMainRepoRoot',
  'resolveDshFsRoots',
  'isProtectedReadOnlyPath',
  'createBus',
  'getDshFsBus',
  'createEchoSuppressor',
  'formatValidationError',
  'formatCommitReceipt',
  'formatDshFsIndex',
  'resolveMountGrantDir',
  'attachDshFsHostRuntime',
]

const SESSION_LIFECYCLE_FNS = [
  'setBoundedMap',
  'addBoundedSet',
  'normalizeArchivedSessionIds',
  'isReapingToCold',
  'classifyAbnormalTurnEnd',
  'classifyColdSessionEvents',
  'hasPendingInbox',
  'hasActiveSubagents',
  'createBus',
  'getSessionLifecycleBus',
  'attachSessionLifecycleBus',
]

const SHARED_SYMBOL_PARITY = [
  {
    scope: 'packages/task-board',
    files: ['packages/task-board/lib/state.js', 'packages/task-board/src/client.board.js'],
    consts: ['DEFAULT_KICKOFF_TEMPLATES'],
    functions: ['replaceKickoffVars', 'renderKickoffTemplate'],
  },
  {
    scope: 'session-lifecycle.v1 bus',
    files: [
      'packages/bark-notify/lib/session-lifecycle.js',
      'packages/chief-of-staff/lib/session-lifecycle.js',
      'packages/event-router/lib/session-lifecycle.js',
      'packages/paseo-hub/lib/session-lifecycle.js',
      'packages/session-groups/lib/session-lifecycle.js',
      'packages/task-board/lib/session-lifecycle.js',
    ],
    functions: SESSION_LIFECYCLE_FNS,
  },
  {
    scope: 'dsh-fs client-events bus',
    files: [
      'packages/cheat-sheet/src/client.js',
      'packages/event-router/src/client.js',
      'packages/model-favorites/src/client.js',
      'packages/prompt-shortcut/src/client.js',
      'packages/roles/src/client.js',
      'packages/task-board/src/client.js',
    ],
    functions: ['getDshFsEventsBus'],
  },
  {
    scope: 'hash menu bus',
    files: [
      'packages/model-reference/src/client.js',
      'packages/roles/src/client.js',
      'packages/task-board/src/client.js',
    ],
    functions: ['hashMenuBus', 'detectHash'],
  },
  {
    scope: 'Pi and ACP host prompt policy',
    files: ['packages/pi-tools/lib/prompt-policy.js', 'packages/acp-workbench/lib/prompt-policy.js'],
    consts: ['PROMPT_SECTION_ROLES', 'HOST_PROMPT'],
    functions: ['registerPromptSectionRole', 'classifyPromptSection', 'isPluginSection', 'isPluginModeSection'],
  },
  {
    scope: 'pi-ai request transforms',
    files: [
      'packages/pi-tools/lib/pi-ai-hook.js',
      'packages/service-tier/lib/pi-ai-hook.js',
    ],
    functions: ['piAiDirectory', 'install', 'addPiAiRequestTransform'],
  },
]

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

function extractBalancedBlock(src, start, openChar, closeChar) {
  const openIdx = src.indexOf(openChar, start)
  if (openIdx < 0) return null
  let depth = 0
  let quote = ''
  for (let i = openIdx; i < src.length; i += 1) {
    const ch = src[i]
    if (quote) {
      if (ch === '\\') { i += 1; continue }
      if (ch === quote) quote = ''
      continue
    }
    if (ch === '\'' || ch === '"' || ch === '`') { quote = ch; continue }
    if (ch === openChar) depth += 1
    else if (ch === closeChar) {
      depth -= 1
      if (depth === 0) return src.slice(start, i + 1).replace(/\s+/g, ' ').trim()
    }
  }
  return null
}

function extractNamedFunction(src, name) {
  const re = new RegExp(`(?:^|\\n)[ \\t]*(?:export\\s+)?(?:async\\s+)?function\\s+${name}\\b`)
  const match = re.exec(src)
  if (!match) return null
  const start = src.indexOf('function', match.index)
  return extractBalancedBlock(src, start, '{', '}')
}

function extractNamedConstObject(src, name) {
  const re = new RegExp(`(?:^|\\n)[ \\t]*(?:export\\s+)?const\\s+${name}\\s*=\\s*\\{`)
  const match = re.exec(src)
  if (!match) return null
  const start = src.indexOf('const', match.index)
  return extractBalancedBlock(src, start, '{', '}')
}

function countSourceLines(src) {
  if (!src) return 0
  let count = 0
  for (let i = 0; i < src.length; i += 1) {
    if (src.charCodeAt(i) === 10) count += 1
  }
  return src.endsWith('\n') ? count : count + 1
}

const packageDirs = readdirSync(PACKAGES).toSorted().filter(dir => existsSync(join(PACKAGES, dir, 'package.json')))
const siblingNames = new Set(packageDirs.map(dir => `dsh-${dir}`))
const slugs = []
const runtimeSlots = []
const seenSourceFiles = new Set()
const discoveredBusRefs = new Map()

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

  const builtClientFiles = new Set()
  if (pkg.exports?.['./client']) {
    const outDir = dirname(join(base, pkg.exports['./client']))
    if (existsSync(outDir)) {
      for (const name of readdirSync(outDir)) {
        if (CLIENT_SRC_RE.test(name)) builtClientFiles.add(join(outDir, name))
      }
    }
  }

  for (const file of collectSourceFiles(base)) {
    const src = readFileSync(file, 'utf8')
    const rel = file.slice(ROOT.length)
    const importMatches = src.matchAll(/(?:\bfrom\s+|require\s*\(\s*|import\s*\(\s*)['"](dsh-[a-z0-9-]+)(?:\/[^'"]*)?['"]/g)
    for (const match of importMatches) {
      const target = match[1]
      if (target !== pkg.name && siblingNames.has(target)) {
        fail(rel, `must not import sibling plugin "${target}" (use window.__DSH_*__ or loose coupling)`)
      }
    }

    if (builtClientFiles.has(file) || /\.test\.m?[jt]s$/.test(rel)) continue
    seenSourceFiles.add(rel)

    const lineCount = countSourceLines(src)
    const lineBudget = SOURCE_LINE_BUDGETS[rel] ?? DEFAULT_SOURCE_MAX_LINES
    if (lineCount > lineBudget) {
      fail(
        rel,
        rel in SOURCE_LINE_BUDGETS
          ? `has ${lineCount} lines, exceeding locked allowlist ceiling of ${lineBudget} lines (split into focused modules instead of growing oversized files)`
          : `has ${lineCount} lines, exceeding ${DEFAULT_SOURCE_MAX_LINES}-line ceiling for source files (split into focused modules)`,
      )
    }
    if (rel in SOURCE_LINE_BUDGETS && lineCount <= DEFAULT_SOURCE_MAX_LINES) {
      fail(rel, `is now ${lineCount} lines (<= ${DEFAULT_SOURCE_MAX_LINES}); remove "${rel}" from SOURCE_LINE_BUDGETS in scripts/dsh-contract.mjs`)
    }

    for (const match of src.matchAll(/\bSymbol\.for\s*\(\s*([^)]+)\s*\)/g)) {
      const arg = match[1].trim()
      const lit = /^(['"`])([^'"`]+)\1$/.exec(arg)
      if (!lit) {
        fail(rel, `Symbol.for(${arg}) must use a string literal key registered in CROSS_PLUGIN_BUSES in scripts/dsh-contract.mjs`)
        continue
      }
      const key = lit[2]
      if (!discoveredBusRefs.has(key)) discoveredBusRefs.set(key, new Set())
      discoveredBusRefs.get(key).add(dir)
      const spec = CROSS_PLUGIN_BUSES[key]
      if (!spec) {
        fail(rel, `unregistered Symbol.for("${key}"); register producers, consumers, and fallback in CROSS_PLUGIN_BUSES in scripts/dsh-contract.mjs`)
        continue
      }
      const participants = new Set([...(spec.producers ?? []), ...(spec.consumers ?? [])])
      if (!participants.has(dir)) {
        fail(rel, `package "${dir}" references Symbol.for("${key}") without being declared in CROSS_PLUGIN_BUSES["${key}"].producers/consumers`)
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
        fail(id, `${formatClientBudgetOverage(clientRel, bytes, budget)} (lazy-load heavy chunks or consciously update CLIENT_SIZE_BUDGETS in scripts/dsh-contract.mjs)`)
      }
      if (dir in CLIENT_SIZE_BUDGETS && bytes <= DEFAULT_CLIENT_MAX_BYTES) {
        fail(id, `${clientRel} is now ${(bytes / 1024).toFixed(1)} KiB (<= 64 KiB); remove "${dir}" from CLIENT_SIZE_BUDGETS in scripts/dsh-contract.mjs`)
      }

      const outDir = dirname(clientPath)
      let totalClientBytes = 0
      for (const name of readdirSync(outDir)) {
        if (!CLIENT_SRC_RE.test(name)) continue
        totalClientBytes += statSync(join(outDir, name)).size
      }
      const totalBudget = CLIENT_TOTAL_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_TOTAL_MAX_BYTES
      if (totalClientBytes > totalBudget) {
        fail(id, `${formatClientBudgetOverage(`${clientRel} (total client bundle)`, totalClientBytes, totalBudget)} (keep lazy chunks bounded or consciously update CLIENT_TOTAL_SIZE_BUDGETS in scripts/dsh-contract.mjs)`)
      }
      if (dir in CLIENT_TOTAL_SIZE_BUDGETS && totalClientBytes <= DEFAULT_CLIENT_TOTAL_MAX_BYTES) {
        fail(id, `total client bundle is now ${(totalClientBytes / 1024).toFixed(1)} KiB (<= ${DEFAULT_CLIENT_TOTAL_MAX_BYTES / 1024} KiB); remove "${dir}" from CLIENT_TOTAL_SIZE_BUDGETS in scripts/dsh-contract.mjs`)
      }

      const srcDir = join(base, 'src')
      const lazyChunks = []
      if (CUSTOM_CLIENT_BUILDS.has(dir)) {
        for (const name of readdirSync(outDir).toSorted()) {
          if (!CLIENT_SRC_RE.test(name) || name === 'client.js') continue
          const builtChunkPath = join(outDir, name)
          const chunkSrc = readFileSync(builtChunkPath, 'utf8')
          const chunkId = /__ModuleLoader__\.load\(\{\s*id:\s*['"]([^'"]+)['"]/.exec(chunkSrc)?.[1]
          const chunkName = /chunk:\s*['"]([^'"]+)['"]/.exec(chunkSrc)?.[1]
          if (chunkId !== pkg.name) fail(id, `${name} bundle id "${chunkId}" should be "${pkg.name}"`)
          if (chunkName !== name) fail(id, `${name} chunk "${chunkName}" should be "${name}"`)
          lazyChunks.push({ fileName: name, outPath: builtChunkPath })
        }
      } else if (existsSync(srcDir)) {
        for (const name of readdirSync(srcDir).toSorted()) {
          if (!CLIENT_SRC_RE.test(name)) continue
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
            lazyChunks.push({ fileName: name, outPath: builtChunkPath })
          }
        }
      }

      try {
        const stats = smokeCheckClientBundle(pkg, clientPath, lazyChunks)
        for (const slot of stats.registeredSlots) {
          runtimeSlots.push({ pkg: pkg.name, dir, ...slot })
        }
        if (lazyChunks.length > 0) {
          await smokeCheckClientAsyncChunks(pkg, clientPath, lazyChunks)
        }
      } catch (error) {
        fail(id, `client smoke check failed: ${error instanceof Error ? error.message : String(error)}`)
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

const slotKeyOwners = new Map()
const slotIdOwners = new Map()
for (const entry of runtimeSlots) {
  if (typeof entry.name !== 'string' || !entry.name) continue
  if (entry.key !== undefined) {
    const k = `${entry.name}\0${entry.key}\0${entry.priority}`
    if (!slotKeyOwners.has(k)) slotKeyOwners.set(k, new Set())
    slotKeyOwners.get(k).add(entry.pkg)
  }
  if (entry.id !== undefined) {
    const k = `${entry.name}\0${entry.id}`
    if (!slotIdOwners.has(k)) slotIdOwners.set(k, new Set())
    slotIdOwners.get(k).add(entry.pkg)
  }
}
for (const [k, owners] of slotKeyOwners) {
  if (owners.size > 1) {
    const [slotName, slotKey, priority] = k.split('\0')
    fail('cross-plugin slots', `collision on slot "${slotName}" key "${slotKey}" at priority ${priority} between ${[...owners].toSorted().join(' and ')}; assign distinct layering priorities`)
  }
}
for (const [k, owners] of slotIdOwners) {
  if (owners.size > 1) {
    const [slotName, slotId] = k.split('\0')
    fail('cross-plugin slots', `duplicate slot id "${slotId}" on "${slotName}" across ${[...owners].toSorted().join(' and ')}`)
  }
}

const slotsByPkg = new Map()
for (const entry of runtimeSlots) {
  if (!slotsByPkg.has(entry.pkg)) slotsByPkg.set(entry.pkg, [])
  slotsByPkg.get(entry.pkg).push(entry)
}
for (const [pkgName, entries] of slotsByPkg) {
  const settingsSections = new Map()
  const settingsIcons = new Set()
  const sidebarPanels = new Set()
  const sidebarTrailings = new Set()
  for (const entry of entries) {
    if (entry.name === 'settings.section') {
      if (typeof entry.id !== 'string' || !entry.id) {
        fail(pkgName, 'settings.section slot must declare a non-empty "id"')
      } else {
        settingsSections.set(entry.id, entry)
        if (!entry.hasLabel) fail(pkgName, `settings.section "${entry.id}" must declare a "label"`)
      }
    } else if (entry.name === 'settings.section.icon') {
      if (typeof entry.id !== 'string' || !entry.id) {
        fail(pkgName, 'settings.section.icon slot must declare a non-empty "id"')
      } else {
        settingsIcons.add(entry.id)
      }
    } else if (entry.name === 'sidebar.panellist' && typeof entry.id === 'string' && entry.id) {
      sidebarPanels.add(entry.id)
    } else if (entry.name === 'sidebar.panellist.trailing' && typeof entry.id === 'string' && entry.id) {
      sidebarTrailings.add(entry.id)
    }
  }
  for (const sectionId of settingsSections.keys()) {
    if (!settingsIcons.has(sectionId)) {
      fail(pkgName, `settings.section "${sectionId}" is missing a paired settings.section.icon slot with the same id`)
    }
  }
  for (const iconId of settingsIcons) {
    if (!settingsSections.has(iconId)) {
      fail(pkgName, `settings.section.icon "${iconId}" has no paired settings.section slot with the same id`)
    }
  }
  for (const trailingId of sidebarTrailings) {
    if (!sidebarPanels.has(trailingId)) {
      fail(pkgName, `sidebar.panellist.trailing "${trailingId}" has no paired sidebar.panellist slot with the same id`)
    }
  }
}

const ownPanelIdsByDir = new Map()
for (const entry of runtimeSlots) {
  if (entry.name === 'sidebar.panellist' && typeof entry.id === 'string' && entry.id) {
    if (!ownPanelIdsByDir.has(entry.dir)) ownPanelIdsByDir.set(entry.dir, new Set())
    ownPanelIdsByDir.get(entry.dir).add(entry.id)
  }
}

const panelNavFiles = []
for (const dir of packageDirs) {
  const srcDir = join(PACKAGES, dir, 'src')
  const ownPanelIds = ownPanelIdsByDir.get(dir) ?? new Set()
  const clientSrcFiles = collectSourceFiles(srcDir)
  let pkgHasPanelNav = false

  for (const file of clientSrcFiles) {
    const rel = file.slice(ROOT.length)
    const src = readFileSync(file, 'utf8')
    const definesPanelNav = /(?:^|\n)[ \t]*(?:export\s+)?function\s+getPanelNavBus\b/.test(src)
    if (definesPanelNav) {
      panelNavFiles.push(rel)
      if (src.includes('dsh-plugins.panel-nav.v1')) pkgHasPanelNav = true
    }

    const constStrings = new Map()
    for (const m of src.matchAll(/\bconst\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*['"]([^'"]+)['"]/g)) {
      constStrings.set(m[1], m[2])
    }

    for (const m of src.matchAll(/\.selectPanel\s*(?:\?\.)?\s*\(/g)) {
      const callBlock = extractBalancedBlock(src, m.index, '(', ')')
      if (!callBlock) continue
      const openIdx = callBlock.indexOf('(')
      const argText = callBlock.slice(openIdx + 1, -1).trim()
      if (!argText || argText === 'undefined') {
        fail(rel, 'selectPanel() must not be called without an argument; pass null to return to conversation, own panel ID, or route cross-panel jumps via getPanelNavBus()?.navigate(panelId, target)')
        continue
      }
      if (argText === 'null') continue
      const strMatch = /^['"]([^'"]+)['"]$/.exec(argText)
      if (strMatch) {
        const literalId = strMatch[1]
        if (literalId === 'conversation') {
          fail(rel, 'use selectPanel(null) to return to conversation instead of selectPanel("conversation")')
          continue
        }
        if (ownPanelIds.has(literalId)) continue
      } else if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(argText)) {
        const resolved = constStrings.get(argText)
        if (resolved && ownPanelIds.has(resolved)) continue
      }

      const preceding = src.slice(Math.max(0, m.index - 280), m.index)
      const hasNavFallback = /\bgetPanelNavBus\s*\(\s*\)\??\.navigate\s*\(/.test(preceding)
        && /!\s*[A-Za-z_$][A-Za-z0-9_$]*\??\.handled\b/.test(preceding)
      if (!hasNavFallback) {
        fail(rel, `cross-panel selectPanel(${argText}) must route through getPanelNavBus()?.navigate(panelId, target) and only call selectPanel() as a !res?.handled fallback`)
      }
    }
  }

  if (ownPanelIds.size > 0 && !pkgHasPanelNav) {
    fail(`packages/${dir}`, 'registers sidebar.panellist without integrating panel-nav.v1 (getPanelNavBus)')
  }
}

const discoveredSessionLifecycleFiles = packageDirs
  .map(dir => `packages/${dir}/lib/session-lifecycle.js`)
  .filter(rel => existsSync(join(ROOT, rel)))

const parityGroups = [
  ...SHARED_SYMBOL_PARITY.map(group => {
    if (group.scope !== 'session-lifecycle.v1 bus') return group
    const files = [...new Set([...group.files, ...discoveredSessionLifecycleFiles])].toSorted()
    return { ...group, files }
  }),
  {
    scope: 'panel-nav bus',
    files: [...new Set(panelNavFiles)].toSorted(),
    functions: ['getPanelNavBus'],
  },
]

for (const group of parityGroups) {
  const loaded = group.files.map(rel => ({ rel, src: readFileSync(join(ROOT, rel), 'utf8') }))
  for (const constName of group.consts ?? []) {
    const variants = new Map()
    for (const { rel, src } of loaded) {
      const body = extractNamedConstObject(src, constName)
      if (!body) {
        fail(group.scope, `missing shared constant "${constName}" in ${rel}`)
        continue
      }
      if (!variants.has(body)) variants.set(body, [])
      variants.get(body).push(rel)
    }
    if (variants.size > 1) {
      const desc = [...variants.values()].map(list => `[${list.join(', ')}]`).join(' vs ')
      fail(group.scope, `shared constant "${constName}" drifted across files: ${desc}; keep mirrored definitions identical`)
    }
  }
  for (const fnName of group.functions ?? []) {
    const variants = new Map()
    for (const { rel, src } of loaded) {
      const body = extractNamedFunction(src, fnName)
      if (!body) {
        fail(group.scope, `missing shared function "${fnName}" in ${rel}`)
        continue
      }
      if (!variants.has(body)) variants.set(body, [])
      variants.get(body).push(rel)
    }
    if (variants.size > 1) {
      const desc = [...variants.values()].map(list => `[${list.join(', ')}]`).join(' vs ')
      fail(group.scope, `shared function "${fnName}" drifted across files: ${desc}; keep mirrored definitions identical`)
    }
  }
}

const LIFECYCLE_DUPLICATE_RE = /\b(?:waitForTreeWork|capacityOf|hasPendingInbox|hasActiveSubagents|waitingSubagents|erroredTurns|turnEpochs|needs_attention|classifyAbnormalTurnEnd)\b/
const LIFECYCLE_RAW_TURN_END_RE = /\breason\??\.kind\b|['"](?:interrupted|blocked|max-tokens|completed|needs_attention)['"]|\b(?:inbox|subagent|attention|errored|notify)\b/i

for (const dir of packageDirs) {
  const libDir = join(PACKAGES, dir, 'lib')
  const serverFiles = collectSourceFiles(libDir).filter(file => !/\/client(?:\.[^/]+)?\.js$/.test(file))
  for (const file of serverFiles) {
    const rel = file.slice(ROOT.length)
    const src = readFileSync(file, 'utf8')

    if (!file.endsWith('/session-lifecycle.js')) {
      const usesLifecycleBus = /\b(?:attachSessionLifecycleBus|getSessionLifecycleBus)\b/.test(src)
      for (const m of src.matchAll(/\.on\s*(?:\?\.)?\s*\(\s*['"]session\/event['"]\s*,/g)) {
        const listener = extractBalancedBlock(src, m.index, '(', ')')
        if (!listener || !/['"]turn\/end['"]/.test(listener)) continue
        if (LIFECYCLE_DUPLICATE_RE.test(listener) || (!usesLifecycleBus && LIFECYCLE_RAW_TURN_END_RE.test(listener))) {
          fail(rel, 'do not hand-roll turn/end lifecycle state tracking in session/event listeners; subscribe via lib/session-lifecycle.js (attachSessionLifecycleBus)')
        }
      }
    }

    for (const m of src.matchAll(/\.([A-Za-z_$][A-Za-z0-9_$]*Owner)\s*(?<![=!<>])=(?!=)\s*([^;\n]+)/g)) {
      const ownerField = m[1]
      if (/^(?:null|undefined)\b/.test(m[2].trim())) continue
      const tail = src.slice(m.index, Math.min(src.length, m.index + 1800))
      const injectMatch = /\b(?:ctx|scope)\.inject\s*(?:\?\.)?\s*\(/.exec(tail)
      if (!injectMatch) continue
      const between = tail.slice(0, injectMatch.index)
      const beforeReleaseRe = new RegExp(`\\.effect\\s*(?:\\?\\.)?\\s*\\([\\s\\S]*?\\.${ownerField}\\s*(?<![=!<>])=(?!=)\\s*null\\b`)
      if (beforeReleaseRe.test(between)) continue
      const injectStart = m.index + injectMatch.index
      const injectCall = extractBalancedBlock(src, injectStart, '(', ')') ?? ''
      const afterInject = src.slice(injectStart + injectCall.length, Math.min(src.length, injectStart + injectCall.length + 500))
      const releaseRe = new RegExp(`\\.${ownerField}\\s*(?<![=!<>])=(?!=)\\s*null\\b`)
      if (releaseRe.test(injectCall) || (beforeReleaseRe.test(afterInject))) {
        fail(rel, `singleton lock "${ownerField}" registers its release inside or after ctx.inject(); register ctx.effect() lock cleanup BEFORE ctx.inject() so early plugin unload cannot leak the lock`)
      }
    }
  }
}

const dshFsSources = packageDirs
  .map(dir => ({ dir, file: join(PACKAGES, dir, 'lib', 'dsh-fs.js') }))
  .filter(entry => existsSync(entry.file))
  .map(entry => ({ ...entry, src: readFileSync(entry.file, 'utf8') }))

for (const fnName of DSH_FS_CANONICAL_FNS) {
  const variants = new Map()
  for (const { dir, src } of dshFsSources) {
    const body = extractNamedFunction(src, fnName)
    if (!body) continue
    if (!variants.has(body)) variants.set(body, [])
    variants.get(body).push(dir)
  }
  if (variants.size > 1) {
    const groups = [...variants.values()].map(list => `[${list.join(', ')}]`).join(' vs ')
    fail('packages/*/lib/dsh-fs.js', `shared helper "${fnName}" drifted across packages: ${groups}; keep vendored lib/dsh-fs.js helpers identical`)
  }
}
for (const { dir, src } of dshFsSources) {
  if (src.includes('export function attachDshFsHostRuntime') && src.includes('desired.add(entry.root)')) {
    fail(`packages/${dir}/lib/dsh-fs.js`, 'attachDshFsHostRuntime must resolve mount dirs with resolveMountGrantDir(entry) instead of raw desired.add(entry.root)')
  }
}

const slugSet = new Set(slugs)

for (const budgeted of Object.keys(CLIENT_SIZE_BUDGETS)) {
  if (!slugSet.has(budgeted)) fail('scripts/dsh-contract.mjs', `unknown package "${budgeted}" in CLIENT_SIZE_BUDGETS`)
}
for (const budgeted of Object.keys(CLIENT_TOTAL_SIZE_BUDGETS)) {
  if (!slugSet.has(budgeted)) fail('scripts/dsh-contract.mjs', `unknown package "${budgeted}" in CLIENT_TOTAL_SIZE_BUDGETS`)
}
for (const [rel, budget] of Object.entries(SOURCE_LINE_BUDGETS)) {
  if (!seenSourceFiles.has(rel)) {
    fail('scripts/dsh-contract.mjs', `stale entry "${rel}" in SOURCE_LINE_BUDGETS (file does not exist or is not a package source file)`)
  } else if (!Number.isInteger(budget) || budget <= DEFAULT_SOURCE_MAX_LINES) {
    fail('scripts/dsh-contract.mjs', `SOURCE_LINE_BUDGETS["${rel}"] must be an integer > ${DEFAULT_SOURCE_MAX_LINES}`)
  }
}
for (const [key, spec] of Object.entries(CROSS_PLUGIN_BUSES)) {
  const producers = Array.isArray(spec?.producers) ? spec.producers : null
  const consumers = Array.isArray(spec?.consumers) ? spec.consumers : null
  if (!producers || !consumers || typeof spec?.fallback !== 'string' || !spec.fallback.trim()) {
    fail('scripts/dsh-contract.mjs', `CROSS_PLUGIN_BUSES["${key}"] must declare producers[], consumers[], and non-empty fallback`)
    continue
  }
  const declared = new Set([...producers, ...consumers])
  for (const pkgDir of declared) {
    if (!slugSet.has(pkgDir)) fail('scripts/dsh-contract.mjs', `unknown package "${pkgDir}" in CROSS_PLUGIN_BUSES["${key}"]`)
  }
  const refs = discoveredBusRefs.get(key)
  if (!refs || refs.size === 0) {
    fail('scripts/dsh-contract.mjs', `stale entry "${key}" in CROSS_PLUGIN_BUSES (no package source references Symbol.for("${key}"))`)
  } else {
    for (const pkgDir of declared) {
      if (!refs.has(pkgDir)) {
        fail('scripts/dsh-contract.mjs', `CROSS_PLUGIN_BUSES["${key}"] lists "${pkgDir}" which no longer references Symbol.for("${key}")`)
      }
    }
  }
}
for (const customDir of CUSTOM_CLIENT_BUILDS.keys()) {
  if (!slugSet.has(customDir)) fail('scripts/dsh-contract.mjs', `unknown package "${customDir}" in CUSTOM_CLIENT_BUILDS`)
}
for (const legacyPkg of LEGACY_MISSING_CLIENT_TEST) {
  if (!slugSet.has(legacyPkg)) fail('scripts/validate.mjs', `unknown package "${legacyPkg}" in LEGACY_MISSING_CLIENT_TEST`)
}

const ALLOWLIST_CHECKS = [
  ['ALLOWED_EVENTSOURCE_FILES', LINT_ALLOWLISTS.eventSource, /\bnew\s+EventSource\b/],
  ['ALLOWED_BODY_OBSERVER_FILES', LINT_ALLOWLISTS.bodyObserver, /\.observe\s*\(\s*document\.body\b/],
  ['ALLOWED_FULL_SESSION_LIST_FILES', LINT_ALLOWLISTS.fullSessionList, /\bsessions(?:\?\.|\.)list\b/],
  ['ALLOWED_IMPERATIVE_STYLE_FILES', LINT_ALLOWLISTS.imperativeStyle, /\.createElement\s*\(\s*['"]style['"]/i],
  ['ALLOWED_NATIVE_DIALOG_FILES', LINT_ALLOWLISTS.nativeDialog, /\b(?:showModal\s*\(|createElement\s*\(\s*['"]dialog['"]|\bh\s*\(\s*['"]dialog['"])/i],
  ['ALLOWED_RAW_LOCALSTORAGE_FILES', LINT_ALLOWLISTS.rawLocalStorage, /\blocalStorage\s*(?:\?\.|\.)\s*(?:getItem|setItem|removeItem|clear)\s*\(/],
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

const DOC_COUNT_CHECKS = [
  ['README.md', /\b(\d+)\s+standalone plugins\b/],
  ['README.zh.md', /(?:^|[^\d])(\d+)\s*个独立的/],
  ['apps/docs/content/docs/index.mdx', /包含\s*(\d+)\s*个独立的/],
  ['apps/docs/content/docs/index.mdx', /全部\s*(\d+)\s*个插件/],
  ['packages/AGENTS.md', /全仓\s*(\d+)\s*插件/],
]
for (const [file, pattern] of DOC_COUNT_CHECKS) {
  const content = readFileSync(join(ROOT, file), 'utf8')
  const match = pattern.exec(content)
  if (!match) fail(file, `missing plugin count matching ${pattern}`)
  else if (Number(match[1]) !== slugs.length) {
    fail(file, `states ${match[1]} plugins, expected ${slugs.length}`)
  }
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
console.log(`✔ all ${slugs.length} packages, ${runtimeSlots.length} runtime slots, ${dshFsSources.length} dsh-fs adapters, and docs valid`)
