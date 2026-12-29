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

const CLIENT_FILE_RE = /\.(?:m?js|jsx)$/
const SERVER_FILE_RE = /\.m?js$/
const CLIENT_BASENAME_RE = /^client(?:\.|$)/
const SIDEBAR_PANELLIST_RE = /['"]sidebar\.panellist['"]/
const RESPONSIVE_MEDIA_RE = /@media\b[^{]*(?:max-width|min-width)|@container\b/
const HOVER_MEDIA_RE = /@media\b[^{]*hover\s*:\s*hover/i
const COARSE_MEDIA_RE = /@media\b[^{]*pointer\s*:\s*coarse/i
const NATIVE_DIALOG_RE = /\b(?:showModal\s*\(|createElement\s*\(\s*['"]dialog['"]|\bh\s*\(\s*['"]dialog['"])/g
const DIALOG_FALLBACK_RE = /!ModalComp|dcs-fallback/
const PLATFORM_TOKEN = '--dsw-alias-bg-module-platform'
const PLATFORM_FALLBACK_RE = /var\(\s*--dsw-alias-(?:card-fill|markdown-code-block|bg-layer-\d)\s*,\s*var\(\s*--dsw-alias-bg-module-platform/
const OPACITY_ZERO_DETECT_RE = /opacity\s*:\s*0(?:\s|;|!|\})/
const OPACITY_ZERO_BODY_RE = /opacity\s*:\s*0(?:\s|;|!|$)/g
const TOUCH_RESTORE_RE = /@media\b[^{]*(?:hover\s*:\s*none|pointer\s*:\s*coarse)[^{]*\{[\s\S]*?opacity\s*:\s*1/i
const INTERACTIVE_SEL_RE = /(?:action|btn|copy|edit|del|menu|reveal|icon|ctrl|tool)/i
const IGNORED_OPACITY_SEL_RE = /\[hidden\]|aria-hidden|disabled|data-actions-reveal|sr-only|skeleton|toast|tooltip/i
const TRAILING_CLASS_RE = /\.([a-zA-Z_-][a-zA-Z0-9_-]*)$/
const STYLE_BLOCK_RE = /text\s*:\s*\(\)\s*=>\s*`([\s\S]*?)`/g
const CSS_COMMENT_RE = /\/\*[\s\S]*?\*\//g
const CSS_RULE_RE = /([^{}@;]+)\{([^{}]+)\}/g
const PCT_KEYFRAME_RE = /^\d+%$/
const WHITESPACE_RE = /\s+/g
const ELEVATION_SHADOW_RE = /--dsw-(?:shadow-lv|elevation-)/
const BORDER_PROP_RE = /^border(?:-(?:top|right|bottom|left))?$/
const BORDER_NONE_RE = /^(?:0|none)\b/
const BORDER_NEUTRAL_RE = /--dsw-alias-border-|--(?:b[1-4]|bd|br|line)\b/
const BORDER_RADIUS_PROP_RE = /^border(?:-[\w-]+)?-radius$/
const CSS_VAR_CALL_RE = /var\([^)]+\)/g
const PX_VALUE_RE = /\b(\d+(?:\.\d+)?)px\b/g
const FULL_ROUND_PCT_RE = /(?:^|\s)(?:50%|100%)(?:\s|$)/
const RAW_VH_RE = /\b\d+(?:\.\d+)?vh\b/
const KEYDOWN_RE = /\b(?:window|document)\.addEventListener\s*\(\s*['"]keydown['"]\s*,\s*([A-Za-z0-9_$]+|\([^)]*\)\s*=>|function)/g
const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/
const ESCAPE_KEY_RE = /['"]Escape['"]/
const NON_ESCAPE_KEY_RE = /key\s*===\s*['"][^E]/
const IME_CHECK_RE = /isComposing|229/
const EDITABLE_CHECK_RE = /INPUT|TEXTAREA|SELECT|isContentEditable|contentEditable|closest\s*\(\s*['"][^'"]*(?:input|textarea)/i
const MODAL_CHECK_RE = /role=["']?(?:alert)?dialog|aria-modal|modal/i
const SIDEBAR_ICON_RE = /['"]data-row-part['"]\s*:\s*['"]icon['"][^}]*\}\s*,\s*(['"`][^'"`]{3,}['"`])/g
const DSH_BUS_RE = /\b(__DSH_[A-Z0-9_]+__)\b/g
const TOOL_REGISTER_RE = /tools\.register\s*\(\s*\{([\s\S]{0,600}?)\}/g
const TOOL_NAME_RE = /\bname\s*:\s*['"]([^'"]+)['"]/
const TOOL_DESC_RE = /\bdescription\s*:\s*['"`]([^'"`\n]{1,160})/

function createLineIndex(src) {
  let newlines = null
  return (index) => {
    if (newlines === null) {
      newlines = []
      let pos = src.indexOf('\n')
      while (pos !== -1) {
        newlines.push(pos)
        pos = src.indexOf('\n', pos + 1)
      }
    }
    let lo = 0
    let hi = newlines.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (newlines[mid] < index) lo = mid + 1
      else hi = mid
    }
    return lo + 1
  }
}

function matchRuleBlocksContaining(src, findNextHit) {
  const matches = []
  let lastMatchEnd = 0
  let searchFrom = 0
  const len = src.length
  while (searchFrom < len) {
    const hit = findNextHit(src, searchFrom)
    if (!hit) break
    let openBrace = -1
    for (let i = hit.start - 1; i >= lastMatchEnd; i -= 1) {
      const ch = src.charCodeAt(i)
      if (ch === 123) {
        openBrace = i
        break
      }
      if (ch === 125) break
    }
    if (openBrace === -1) {
      searchFrom = hit.end
      continue
    }
    let closeBrace = -1
    let nextOpen = -1
    for (let j = hit.end; j < len; j += 1) {
      const ch = src.charCodeAt(j)
      if (ch === 125) {
        closeBrace = j
        break
      }
      if (ch === 123) {
        nextOpen = j
        break
      }
    }
    if (closeBrace === -1) {
      searchFrom = nextOpen === -1 ? len : nextOpen
      continue
    }
    let regionStart = lastMatchEnd
    for (let k = openBrace - 1; k >= lastMatchEnd; k -= 1) {
      const ch = src.charCodeAt(k)
      if (ch === 123 || ch === 125) {
        regionStart = k + 1
        break
      }
    }
    let matchStart = -1
    for (let p = regionStart; p < openBrace; p += 1) {
      const ch = src.charCodeAt(p)
      if (ch !== 59 && ch !== 64) {
        matchStart = p
        break
      }
    }
    if (matchStart !== -1) {
      matches.push({
        index: matchStart,
        selector: src.slice(matchStart, openBrace),
        body: src.slice(openBrace + 1, closeBrace),
      })
      lastMatchEnd = closeBrace + 1
    }
    searchFrom = closeBrace + 1
  }
  return matches
}

function findNextPlatformToken(src, from) {
  const idx = src.indexOf(PLATFORM_TOKEN, from)
  return idx === -1 ? null : { start: idx, end: idx + PLATFORM_TOKEN.length }
}

function findNextOpacityZero(src, from) {
  OPACITY_ZERO_BODY_RE.lastIndex = from
  const m = OPACITY_ZERO_BODY_RE.exec(src)
  return m ? { start: m.index, end: m.index + m[0].length } : null
}

function extractBalancedWindow(src, start, maxLen = 1400) {
  return src.slice(start, Math.min(src.length, start + maxLen))
}

function hasPxInRange(str, check) {
  PX_VALUE_RE.lastIndex = 0
  let m
  while ((m = PX_VALUE_RE.exec(str)) !== null) {
    if (check(Number(m[1]))) return true
  }
  return false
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
  const clientFiles = listFiles(srcDir, name => CLIENT_FILE_RE.test(name))
  const serverFiles = listFiles(libDir, name => SERVER_FILE_RE.test(name) && !CLIENT_BASENAME_RE.test(name))

  let hasSidebarPanel = false
  let hasPanelNav = false
  let hasResponsiveMedia = false
  let hasHoverMedia = false
  let hasCoarseMedia = false
  let hasEventsBus = false

  for (const file of clientFiles) {
    const rel = file.slice(ROOT.length + 1)
    const src = readFileSync(file, 'utf8')
    const lineAt = createLineIndex(src)

    if (!hasSidebarPanel && src.includes('sidebar.panellist') && SIDEBAR_PANELLIST_RE.test(src)) hasSidebarPanel = true
    if (!hasPanelNav && (src.includes('getPanelNavBus') || src.includes('__DSH_PANEL_NAV__'))) hasPanelNav = true
    if (!hasEventsBus && src.includes('getDshFsEventsBus')) hasEventsBus = true
    if (!hasResponsiveMedia && (src.includes('@media') || src.includes('@container')) && RESPONSIVE_MEDIA_RE.test(src)) hasResponsiveMedia = true
    if (!hasHoverMedia && src.includes('@media') && HOVER_MEDIA_RE.test(src)) hasHoverMedia = true
    if (!hasCoarseMedia && src.includes('@media') && COARSE_MEDIA_RE.test(src)) hasCoarseMedia = true

    if (src.includes('showModal') || src.includes("'dialog'") || src.includes('"dialog"')) {
      for (const m of src.matchAll(NATIVE_DIALOG_RE)) {
        const ctx = src.slice(Math.max(0, m.index - 120), m.index + 80)
        const isFallback = DIALOG_FALLBACK_RE.test(ctx)
        findings.nativeDialog.push({ pkg: dir, file: rel, line: lineAt(m.index), fallback: isFallback })
      }
    }

    if (src.includes(PLATFORM_TOKEN)) {
      for (const m of matchRuleBlocksContaining(src, findNextPlatformToken)) {
        const sel = m.selector.trim().slice(-70)
        const isFallbackOnly = PLATFORM_FALLBACK_RE.test(m.body)
        if (!isFallbackOnly) {
          findings.brightInsetBg.push({ pkg: dir, file: rel, line: lineAt(m.index), selector: sel })
        }
      }
    }

    if (src.includes('opacity') && OPACITY_ZERO_DETECT_RE.test(src)) {
      let hasTouchRestore = null
      for (const m of matchRuleBlocksContaining(src, findNextOpacityZero)) {
        const before = src.slice(Math.max(0, m.index - 160), m.index)
        if (HOVER_MEDIA_RE.test(before)) continue
        const sel = m.selector.trim().slice(-80)
        if (!INTERACTIVE_SEL_RE.test(sel)) continue
        if (IGNORED_OPACITY_SEL_RE.test(sel)) continue
        const clsMatch = TRAILING_CLASS_RE.exec(sel)
        const cls = clsMatch?.[1]
        const hoverRestores = cls
          ? new RegExp(`:hover[^{]*\\.${cls}\\b[^{]*\\{[^}]*opacity\\s*:\\s*1`).test(src)
          : false
        if (hoverRestores) {
          if (hasTouchRestore === null) hasTouchRestore = TOUCH_RESTORE_RE.test(src)
          if (!hasTouchRestore) {
            findings.hoverOnlyHidden.push({ pkg: dir, file: rel, line: lineAt(m.index), selector: sel })
          }
        }
      }
    }

    if (src.includes('text')) {
      for (const block of src.matchAll(STYLE_BLOCK_RE)) {
        const rawCss = block[1]
        const css = rawCss.includes('/*') ? rawCss.replace(CSS_COMMENT_RE, '') : rawCss
        const baseIndex = block.index
        for (const m of css.matchAll(CSS_RULE_RE)) {
          const rawSel = m[1].trim()
          const body = m[2].trim()
          if (!rawSel || !body || rawSel.startsWith('@') || rawSel === 'from' || rawSel === 'to' || PCT_KEYFRAME_RE.test(rawSel)) continue

          let hasCornerRound = false
          let hasElevation = false
          let hasNeutralBorder = false
          let radiusValues = null
          let rawVhEntries = null

          let declStart = 0
          const bodyLen = body.length
          while (declStart <= bodyLen) {
            let declEnd = body.indexOf(';', declStart)
            if (declEnd === -1) declEnd = bodyLen
            if (declEnd > declStart) {
              const colonIdx = body.indexOf(':', declStart)
              if (colonIdx !== -1 && colonIdx < declEnd) {
                const p = body.slice(declStart, colonIdx).trim().toLowerCase()
                const v = body.slice(colonIdx + 1, declEnd).trim()
                if (p === 'corner-shape') {
                  if (v === 'round') hasCornerRound = true
                } else if (p === 'box-shadow') {
                  if (!hasElevation && v.includes('--dsw-') && ELEVATION_SHADOW_RE.test(v)) hasElevation = true
                } else if (p.startsWith('border')) {
                  if (BORDER_RADIUS_PROP_RE.test(p)) {
                    if (!radiusValues) radiusValues = [v]
                    else radiusValues.push(v)
                  } else if (!hasNeutralBorder && BORDER_PROP_RE.test(p) && !BORDER_NONE_RE.test(v) && BORDER_NEUTRAL_RE.test(v)) {
                    hasNeutralBorder = true
                  }
                }
                if (v.includes('vh') && RAW_VH_RE.test(v)) {
                  if (!rawVhEntries) rawVhEntries = [`${p}: ${v}`]
                  else rawVhEntries.push(`${p}: ${v}`)
                }
              }
            }
            declStart = declEnd + 1
          }

          let cachedLine = -1
          let cachedSel = null
          const getLine = () => {
            if (cachedLine === -1) cachedLine = lineAt(baseIndex + m.index)
            return cachedLine
          }
          const getSel = () => {
            if (cachedSel === null) cachedSel = rawSel.replace(WHITESPACE_RE, ' ').slice(-80)
            return cachedSel
          }

          if (hasElevation && hasNeutralBorder) {
            findings.elevationWithBorder.push({ pkg: dir, file: rel, line: getLine(), selector: getSel() })
          }
          if (radiusValues) {
            for (const v of radiusValues) {
              const lit = v.includes('var(') ? v.replace(CSS_VAR_CALL_RE, '') : v
              if (lit.includes('px') && hasPxInRange(lit, n => n > 4 && n < 99)) {
                findings.unscaledRadii.push({ pkg: dir, file: rel, line: getLine(), selector: getSel(), value: v })
              }
              const isFullRound = FULL_ROUND_PCT_RE.test(v) || (v.includes('px') && hasPxInRange(v, n => n >= 99))
              if (isFullRound && !hasCornerRound) {
                findings.missingCornerShape.push({ pkg: dir, file: rel, line: getLine(), selector: getSel(), value: v })
              }
            }
          }
          if (rawVhEntries) {
            for (const value of rawVhEntries) {
              findings.rawVh.push({ pkg: dir, file: rel, line: getLine(), selector: getSel(), value })
            }
          }
        }
      }
    }

    if (src.includes('keydown') && src.includes('addEventListener')) {
      for (const m of src.matchAll(KEYDOWN_RE)) {
        const handlerName = m[1]
        let body = extractBalancedWindow(src, m.index, 1200)
        if (IDENT_RE.test(handlerName)) {
          const defRe = new RegExp(`(?:const|let|var|function)\\s+${handlerName}\\b[\\s\\S]{0,1600}`)
          const defMatch = defRe.exec(src.slice(Math.max(0, m.index - 3200), m.index + 400))
          if (defMatch) body = defMatch[0]
        }
        const isEscapeOnly = ESCAPE_KEY_RE.test(body) && !NON_ESCAPE_KEY_RE.test(body)
        const checksIme = IME_CHECK_RE.test(body)
        const checksEditable = EDITABLE_CHECK_RE.test(body)
        const checksModal = MODAL_CHECK_RE.test(body)
        if (!isEscapeOnly && (!checksEditable || !checksIme)) {
          findings.unguardedKeydown.push({
            pkg: dir,
            file: rel,
            line: lineAt(m.index),
            handler: handlerName,
            checksIme,
            checksEditable,
            checksModal,
          })
        }
      }
    }

    if (src.includes('data-row-part')) {
      for (const m of src.matchAll(SIDEBAR_ICON_RE)) {
        findings.sidebarIconOverflow.push({ pkg: dir, file: rel, line: lineAt(m.index), text: m[1].slice(0, 40) })
      }
    }

    if (src.includes('__DSH_')) {
      for (const m of src.matchAll(DSH_BUS_RE)) {
        const bus = m[1]
        if (!busMap.has(bus)) busMap.set(bus, new Set())
        busMap.get(bus).add(dir)
      }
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
  for (const file of serverFiles) {
    const rel = file.slice(ROOT.length + 1)
    const src = readFileSync(file, 'utf8')
    if (file === dshFsPath && src.includes('attachDshFsHostRuntime')) {
      const hasRoGuard = src.includes('isProtectedReadOnlyPath')
      const hasGrantDir = src.includes('resolveMountGrantDir') && !src.includes('desired.add(entry.root)')
      if (!hasRoGuard || !hasGrantDir) {
        findings.dshFsGaps.push({ pkg: dir, hasRoGuard, hasGrantDir, hasEventsBus })
      }
    }
    if (src.includes('__DSH_')) {
      for (const m of src.matchAll(DSH_BUS_RE)) {
        const bus = m[1]
        if (!busMap.has(bus)) busMap.set(bus, new Set())
        busMap.get(bus).add(dir)
      }
    }
    if (src.includes('tools.register')) {
      const lineAt = createLineIndex(src)
      for (const m of src.matchAll(TOOL_REGISTER_RE)) {
        const block = m[1]
        const nameMatch = TOOL_NAME_RE.exec(block)
        const descMatch = TOOL_DESC_RE.exec(block)
        if (nameMatch && (!descMatch || descMatch[1].trim().length < 16)) {
          findings.toolDescriptions.push({
            pkg: dir,
            file: rel,
            line: lineAt(m.index),
            tool: nameMatch[1],
            desc: descMatch?.[1] ?? '(missing)',
          })
        }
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
