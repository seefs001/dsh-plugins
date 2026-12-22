#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import {
  CLIENT_SIZE_BUDGETS,
  DEFAULT_CLIENT_MAX_BYTES,
  PACKAGES,
  ROOT,
} from './dsh-contract.mjs'

const { values: { json: jsonMode, strict: strictMode, pkg: packages = [] } } = parseArgs({
  options: {
    json: { type: 'boolean' },
    strict: { type: 'boolean' },
    pkg: { type: 'string', multiple: true },
  },
})
const filters = new Set(packages.flatMap(value => value.split(',').map(name => name.trim())))

function listFiles(dir, matcher, out = []) {
  if (!existsSync(dir)) return out
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'test' || entry.name === 'generated') continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) listFiles(full, matcher, out)
    else if (matcher(entry.name)) out.push(full)
  }
  return out
}

function lineOf(src, index) {
  let line = 1
  for (let i = 0; i < index; i += 1) {
    if (src.charCodeAt(i) === 10) line += 1
  }
  return line
}

function extractBalancedWindow(src, start, maxLen = 1400) {
  return src.slice(start, Math.min(src.length, start + maxLen))
}

const packageDirs = readdirSync(PACKAGES)
  .toSorted()
  .filter(dir => existsSync(join(PACKAGES, dir, 'package.json')))
  .filter(dir => !filters.size || filters.has(dir))

for (const name of filters) {
  if (!packageDirs.includes(name)) throw new Error(`Unknown package "${name}"`)
}

const findings = {
  nativeDialog: [],
  brightInsetBg: [],
  hoverOnlyHidden: [],
  unscaledRadii: [],
  missingCornerShape: [],
  elevationWithBorder: [],
  rawVh: [],
  unguardedKeydown: [],
  sidebarIconOverflow: [],
  panelNavMissing: [],
  dshFsGaps: [],
  busTopology: {},
  toolDescriptions: [],
  bundleHeadroom: [],
  mobileBreakpoints: [],
}

const busMap = new Map()

for (const dir of packageDirs) {
  const base = join(PACKAGES, dir)
  const pkg = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8'))
  const srcDir = join(base, 'src')
  const libDir = join(base, 'lib')
  const clientFiles = listFiles(srcDir, name => /\.(?:m?js|jsx)$/.test(name))
  const serverFiles = listFiles(libDir, name => /\.m?js$/.test(name) && !/^client(?:\.|$)/.test(name))

  let hasSidebarPanel = false
  let hasPanelNav = false
  let hasResponsiveMedia = false
  let hasHoverMedia = false
  let hasCoarseMedia = false

  for (const file of clientFiles) {
    const rel = file.slice(ROOT.length + 1)
    const src = readFileSync(file, 'utf8')

    if (/['"]sidebar\.panellist['"]/.test(src)) hasSidebarPanel = true
    if (src.includes('getPanelNavBus') || src.includes('__DSH_PANEL_NAV__')) hasPanelNav = true
    if (/@media\b[^{]*(?:max-width|min-width)|@container\b/.test(src)) hasResponsiveMedia = true
    if (/@media\b[^{]*hover\s*:\s*hover/i.test(src)) hasHoverMedia = true
    if (/@media\b[^{]*pointer\s*:\s*coarse/i.test(src)) hasCoarseMedia = true

    for (const m of src.matchAll(/\b(?:showModal\s*\(|createElement\s*\(\s*['"]dialog['"]|\bh\s*\(\s*['"]dialog['"])/g)) {
      const ctx = src.slice(Math.max(0, m.index - 120), m.index + 80)
      const isFallback = /!ModalComp/.test(ctx) || /dcs-fallback/.test(ctx)
      findings.nativeDialog.push({ pkg: dir, file: rel, line: lineOf(src, m.index), fallback: isFallback })
    }

    for (const m of src.matchAll(/([^{};@][^{}]*?)\{([^{}]*--dsw-alias-bg-module-platform[^{}]*)\}/g)) {
      const sel = m[1].trim().slice(-70)
      const body = m[2]
      const isFallbackOnly = /var\(\s*--dsw-alias-(?:card-fill|markdown-code-block|bg-layer-\d)\s*,\s*var\(\s*--dsw-alias-bg-module-platform/.test(body)
      if (!isFallbackOnly) {
        findings.brightInsetBg.push({ pkg: dir, file: rel, line: lineOf(src, m.index), selector: sel })
      }
    }

    if (/opacity\s*:\s*0(?:\s|;|!|\})/.test(src)) {
      const hasTouchRestore = /@media\b[^{]*(?:hover\s*:\s*none|pointer\s*:\s*coarse)[^{]*\{[\s\S]*?opacity\s*:\s*1/i.test(src)
      for (const m of src.matchAll(/([^{};@][^{}]*?)\{([^{}]*opacity\s*:\s*0(?:\s|;|!|$)[^{}]*)\}/g)) {
        const before = src.slice(Math.max(0, m.index - 160), m.index)
        if (/@media\b[^{]*hover\s*:\s*hover/i.test(before)) continue
        const sel = m[1].trim().slice(-80)
        if (!/(?:action|btn|copy|edit|del|menu|reveal|icon|ctrl|tool)/i.test(sel)) continue
        if (/\[hidden\]|aria-hidden|disabled|data-actions-reveal|sr-only|skeleton|toast|tooltip/i.test(sel)) continue
        const clsMatch = sel.match(/\.([a-zA-Z_-][a-zA-Z0-9_-]*)$/)
        const cls = clsMatch?.[1]
        const hoverRestores = cls
          ? new RegExp(`:hover[^{]*\\.${cls}\\b[^{]*\\{[^}]*opacity\\s*:\\s*1`).test(src)
          : false
        if (hoverRestores && !hasTouchRestore) {
          findings.hoverOnlyHidden.push({ pkg: dir, file: rel, line: lineOf(src, m.index), selector: sel })
        }
      }
    }

    for (const block of src.matchAll(/text\s*:\s*\(\)\s*=>\s*`([\s\S]*?)`/g)) {
      const css = block[1].replace(/\/\*[\s\S]*?\*\//g, '')
      const baseIndex = block.index
      for (const m of css.matchAll(/([^{}@;]+)\{([^{}]+)\}/g)) {
        const sel = m[1].trim().replace(/\s+/g, ' ')
        const body = m[2].trim()
        if (!sel || !body || sel.startsWith('@') || sel === 'from' || sel === 'to' || /^\d+%$/.test(sel)) continue
        const decls = body.split(';').map(d => d.trim()).filter(Boolean).map(d => {
          const idx = d.indexOf(':')
          return idx === -1 ? null : [d.slice(0, idx).trim().toLowerCase(), d.slice(idx + 1).trim()]
        }).filter(Boolean)
        const line = lineOf(src, baseIndex + m.index)
        const hasCornerRound = decls.some(([p, v]) => p === 'corner-shape' && v === 'round')
        const hasElevation = decls.some(([p, v]) => p === 'box-shadow' && /--dsw-(?:shadow-lv|elevation-)/.test(v))
        const hasNeutralBorder = decls.some(([p, v]) =>
          /^border(?:-(?:top|right|bottom|left))?$/.test(p) &&
          !/^(?:0|none)\b/.test(v) &&
          /--dsw-alias-border-|--(?:b[1-4]|bd|br|line)\b/.test(v))
        if (hasElevation && hasNeutralBorder) {
          findings.elevationWithBorder.push({ pkg: dir, file: rel, line, selector: sel.slice(-80) })
        }
        for (const [p, v] of decls) {
          if (/^border(?:-[\w-]+)?-radius$/.test(p)) {
            const lit = v.replace(/var\([^)]+\)/g, '')
            if ([...lit.matchAll(/\b(\d+(?:\.\d+)?)px\b/g)].some(([, n]) => Number(n) > 4 && Number(n) < 99)) {
              findings.unscaledRadii.push({ pkg: dir, file: rel, line, selector: sel.slice(-80), value: v })
            }
            const isFullRound = /(?:^|\s)(?:50%|100%)(?:\s|$)/.test(v) ||
              [...v.matchAll(/\b(\d+(?:\.\d+)?)px\b/g)].some(([, n]) => Number(n) >= 99)
            if (isFullRound && !hasCornerRound) {
              findings.missingCornerShape.push({ pkg: dir, file: rel, line, selector: sel.slice(-80), value: v })
            }
          }
          if (/\b\d+(?:\.\d+)?vh\b/.test(v)) {
            findings.rawVh.push({ pkg: dir, file: rel, line, selector: sel.slice(-80), value: `${p}: ${v}` })
          }
        }
      }
    }

    for (const m of src.matchAll(/\b(?:window|document)\.addEventListener\s*\(\s*['"]keydown['"]\s*,\s*([A-Za-z0-9_$]+|\([^)]*\)\s*=>|function)/g)) {
      const handlerName = m[1]
      let body = extractBalancedWindow(src, m.index, 1200)
      if (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(handlerName)) {
        const defRe = new RegExp(`(?:const|let|var|function)\\s+${handlerName}\\b[\\s\\S]{0,1600}`)
        const defMatch = defRe.exec(src.slice(Math.max(0, m.index - 3200), m.index + 400))
        if (defMatch) body = defMatch[0]
      }
      const isEscapeOnly = /['"]Escape['"]/.test(body) && !/key\s*===\s*['"][^E]/.test(body)
      const checksIme = /isComposing|229/.test(body)
      const checksEditable = /INPUT|TEXTAREA|SELECT|isContentEditable|contentEditable|closest\s*\(\s*['"][^'"]*(?:input|textarea)/i.test(body)
      const checksModal = /role=["']?(?:alert)?dialog|aria-modal|modal/i.test(body)
      if (!isEscapeOnly && (!checksEditable || !checksIme)) {
        findings.unguardedKeydown.push({
          pkg: dir,
          file: rel,
          line: lineOf(src, m.index),
          handler: handlerName,
          checksIme,
          checksEditable,
          checksModal,
        })
      }
    }

    for (const m of src.matchAll(/['"]data-row-part['"]\s*:\s*['"]icon['"][^}]*\}\s*,\s*(['"`][^'"`]{3,}['"`])/g)) {
      findings.sidebarIconOverflow.push({ pkg: dir, file: rel, line: lineOf(src, m.index), text: m[1].slice(0, 40) })
    }

    for (const m of src.matchAll(/\b(__DSH_[A-Z0-9_]+__)\b/g)) {
      const bus = m[1]
      if (!busMap.has(bus)) busMap.set(bus, new Set())
      busMap.get(bus).add(dir)
    }
  }

  if (hasSidebarPanel) {
    if (!hasPanelNav) findings.panelNavMissing.push(dir)
    findings.mobileBreakpoints.push({
      pkg: dir,
      responsive: hasResponsiveMedia,
      hoverGuard: hasHoverMedia,
      coarseGuard: hasCoarseMedia,
    })
  }

  const dshFsPath = join(libDir, 'dsh-fs.js')
  if (existsSync(dshFsPath)) {
    const fsSrc = readFileSync(dshFsPath, 'utf8')
    if (fsSrc.includes('attachDshFsHostRuntime')) {
      const hasRoGuard = fsSrc.includes('isProtectedReadOnlyPath')
      const hasGrantDir = fsSrc.includes('resolveMountGrantDir') && !fsSrc.includes('desired.add(entry.root)')
      const clientJoined = clientFiles.map(f => readFileSync(f, 'utf8')).join('\n')
      const hasEventsBus = clientJoined.includes('getDshFsEventsBus')
      if (!hasRoGuard || !hasGrantDir) {
        findings.dshFsGaps.push({ pkg: dir, hasRoGuard, hasGrantDir, hasEventsBus })
      }
    }
  }

  for (const file of serverFiles) {
    const rel = file.slice(ROOT.length + 1)
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(/\b(__DSH_[A-Z0-9_]+__)\b/g)) {
      const bus = m[1]
      if (!busMap.has(bus)) busMap.set(bus, new Set())
      busMap.get(bus).add(dir)
    }
    for (const m of src.matchAll(/tools\.register\s*\(\s*\{([\s\S]{0,600}?)\}/g)) {
      const block = m[1]
      const nameMatch = /\bname\s*:\s*['"]([^'"]+)['"]/.exec(block)
      const descMatch = /\bdescription\s*:\s*['"`]([^'"`\n]{1,160})/.exec(block)
      if (nameMatch && (!descMatch || descMatch[1].trim().length < 16)) {
        findings.toolDescriptions.push({
          pkg: dir,
          file: rel,
          line: lineOf(src, m.index),
          tool: nameMatch[1],
          desc: descMatch?.[1] ?? '(missing)',
        })
      }
    }
  }

  const clientRel = pkg.exports?.['./client']
  if (pkg.dsh?.client && clientRel && existsSync(join(base, clientRel))) {
    const bytes = statSync(join(base, clientRel)).size
    const budget = CLIENT_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_MAX_BYTES
    const ratio = bytes / budget
    findings.bundleHeadroom.push({
      pkg: dir,
      kib: Number((bytes / 1024).toFixed(1)),
      budgetKib: Number((budget / 1024).toFixed(0)),
      pct: Number((ratio * 100).toFixed(1)),
    })
  }
}

findings.bundleHeadroom.sort((a, b) => b.pct - a.pct)
for (const [bus, pkgs] of [...busMap.entries()].toSorted((a, b) => a[0].localeCompare(b[0]))) {
  findings.busTopology[bus] = [...pkgs].toSorted()
}

const criticalCount =
  findings.nativeDialog.filter(x => !x.fallback).length +
  findings.hoverOnlyHidden.length +
  findings.unscaledRadii.length +
  findings.missingCornerShape.length +
  findings.elevationWithBorder.length +
  findings.rawVh.length +
  findings.sidebarIconOverflow.length +
  findings.panelNavMissing.length +
  findings.dshFsGaps.length +
  findings.toolDescriptions.length

if (jsonMode) {
  console.log(JSON.stringify({ packagesAudited: packageDirs.length, criticalCount, findings }, null, 2))
} else {
  const t0 = performance.now()
  console.log(`DSH Plugins Static UI/UX & Collab Audit (${packageDirs.length} packages, ${(t0).toFixed(0)}ms)`)
  console.log(`  P0 native <dialog>/showModal (non-fallback): ${findings.nativeDialog.filter(x => !x.fallback).length} (fallback: ${findings.nativeDialog.filter(x => x.fallback).length})`)
  console.log(`  P1 touch-invisible hover-only opacity:0:     ${findings.hoverOnlyHidden.length}`)
  console.log(`  P1 unscaled literal border-radius (5-98px):  ${findings.unscaledRadii.length}`)
  console.log(`  P1 full-round missing corner-shape: round:   ${findings.missingCornerShape.length}`)
  console.log(`  P1 elevation shadow paired w/ neutral border:${findings.elevationWithBorder.length}`)
  console.log(`  P1 raw vh unit in client stylesheet:         ${findings.rawVh.length}`)
  console.log(`  P1 sidebar [data-row-part=icon] overflow:    ${findings.sidebarIconOverflow.length}`)
  console.log(`  P1 sidebar.panellist missing panel-nav.v1:   ${findings.panelNavMissing.length}`)
  console.log(`  P1 dsh-fs missing ro/mount-grant guards:     ${findings.dshFsGaps.length}`)
  console.log(`  P2 ctx.tools weak/missing description:       ${findings.toolDescriptions.length}`)
  console.log(`  Info --dsw-alias-bg-module-platform direct:  ${findings.brightInsetBg.length}`)
  console.log(`  Info global keydown review candidates:       ${findings.unguardedKeydown.length}`)
  console.log(`  Info window.__DSH_*__ cross-plugin buses:    ${Object.keys(findings.busTopology).length}`)
  console.log('\nTop 8 client bundles by budget utilization:')
  for (const b of findings.bundleHeadroom.slice(0, 8)) {
    console.log(`  ${b.pkg.padEnd(22)} ${String(b.kib).padStart(5)} / ${String(b.budgetKib).padStart(3)} KiB (${b.pct}%)`)
  }
  console.log('\nCross-plugin __DSH_*__ bus topology:')
  for (const [bus, pkgs] of Object.entries(findings.busTopology)) {
    const tag = pkgs.length === 1 ? ' [single-pkg]' : ''
    console.log(`  ${bus.padEnd(32)} (${pkgs.length}): ${pkgs.join(', ')}${tag}`)
  }
  if (criticalCount > 0) {
    console.log('\nCritical findings:')
    for (const x of findings.nativeDialog.filter(v => !v.fallback)) console.log(`  ✖ nativeDialog: ${x.file}:${x.line}`)
    for (const x of findings.hoverOnlyHidden) console.log(`  ✖ hoverOnlyHidden: ${x.file}:${x.line} ${x.selector}`)
    for (const x of findings.unscaledRadii) console.log(`  ✖ unscaledRadii: ${x.file}:${x.line} ${x.selector} (${x.value})`)
    for (const x of findings.missingCornerShape) console.log(`  ✖ missingCornerShape: ${x.file}:${x.line} ${x.selector} (${x.value})`)
    for (const x of findings.elevationWithBorder) console.log(`  ✖ elevationWithBorder: ${x.file}:${x.line} ${x.selector}`)
    for (const x of findings.rawVh) console.log(`  ✖ rawVh: ${x.file}:${x.line} ${x.selector} (${x.value})`)
    for (const x of findings.sidebarIconOverflow) console.log(`  ✖ sidebarIconOverflow: ${x.file}:${x.line} ${x.text}`)
    for (const x of findings.panelNavMissing) console.log(`  ✖ panelNavMissing: packages/${x}`)
    for (const x of findings.dshFsGaps) console.log(`  ✖ dshFsGaps: packages/${x.pkg}`)
    for (const x of findings.toolDescriptions) console.log(`  ✖ toolDescription: ${x.file}:${x.line} ${x.tool}`)
  }
}

if (strictMode && criticalCount > 0) process.exit(1)
