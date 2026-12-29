#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { ROOT } from './dsh-contract.mjs'

const DEFAULT_PLUGINS = [
  'task-board',
  'chief-of-staff',
  'session-groups',
  'roles',
  'prompt-shortcut',
  'model-favorites',
  'git-changes',
  'acp-workbench',
]

const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900, deviceScaleFactor: 2, mobile: false },
  { id: 'narrow', width: 420, height: 844, deviceScaleFactor: 2, mobile: true },
]

const CORE_THEME_TOKENS = [
  '--dsw-alias-bg-base',
  '--dsw-alias-bg-layer-1',
  '--dsw-alias-card-fill',
  '--dsw-alias-border-l1',
  '--dsw-alias-border-l2',
  '--dsw-alias-label-primary',
  '--dsw-alias-label-secondary',
  '--dsw-alias-label-tertiary',
  '--dsw-alias-state-business-primary',
  '--dsw-specific-sidebar-fill',
  '--dsw-radius-sm',
  '--dsw-radius-md',
  '--dsw-radius-lg',
]

const SURFACE_SPECS = [
  { id: 'chat', panelLabels: null, expandMore: false },
  { id: 'task-board', panelLabels: ['任务看板', 'Task Board'], expandMore: false, plugin: 'task-board' },
  { id: 'chief-of-staff', panelLabels: ['总控 AI', 'Chief of Staff'], expandMore: false, plugin: 'chief-of-staff' },
  { id: 'roles', panelLabels: ['角色', 'Roles'], expandMore: true, plugin: 'roles' },
]

const sleep = ms => new Promise(res => setTimeout(res, ms))

function parseArgs(argv) {
  const options = {
    plugins: [...DEFAULT_PLUGINS],
    chromeBin: process.env.CHROME_BIN || null,
    dshBin: process.env.DSH_BIN || 'dsh',
    port: 0,
    cdpPort: 0,
    timeoutMs: 30_000,
    json: false,
    selfTest: false,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--') continue
    if (arg === '--json') options.json = true
    else if (arg === '--self-test') options.selfTest = true
    else if (arg === '--plugins' && argv[i + 1]) {
      options.plugins = argv[++i]
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    } else if (arg === '--chrome' && argv[i + 1]) {
      options.chromeBin = resolve(argv[++i])
    } else if (arg === '--dsh' && argv[i + 1]) {
      options.dshBin = argv[++i]
    } else if (arg === '--port' && argv[i + 1]) {
      options.port = Number.parseInt(argv[++i], 10)
    } else if (arg === '--cdp-port' && argv[i + 1]) {
      options.cdpPort = Number.parseInt(argv[++i], 10)
    } else if (arg === '--timeout-ms' && argv[i + 1]) {
      options.timeoutMs = Number.parseInt(argv[++i], 10)
    } else if (arg === '--help' || arg === '-h') {
      process.stdout.write(
        [
          'Usage: node scripts/verify-viewport-geometry.mjs [options]',
          '',
          'Options:',
          `  --plugins <a,b,c>   Local packages to mount (default: ${DEFAULT_PLUGINS.join(',')})`,
          '  --chrome <path>     Override Chrome/Chromium binary path (or CHROME_BIN)',
          '  --dsh <bin>         Override dsh binary path (or DSH_BIN)',
          '  --port <n>          Fixed port for isolated dsh instance (default: ephemeral)',
          '  --cdp-port <n>      Fixed port for headless Chrome CDP (default: ephemeral)',
          '  --timeout-ms <n>    Startup timeout in ms (default: 30000)',
          '  --self-test         Inject synthetic IACVT + overflow faults and verify detection',
          '  --json              Emit machine-readable JSON report',
          '',
        ].join('\n'),
      )
      process.exit(0)
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }
  return options
}

function resolveChromeBinary(override) {
  if (override) {
    if (!existsSync(override)) throw new Error(`Chrome binary not found at ${override}`)
    return override
  }
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ]
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate
  }
  for (const cmd of ['google-chrome', 'chromium', 'chromium-browser']) {
    const res = spawnSync('which', [cmd], { encoding: 'utf8' })
    const found = (res.stdout || '').trim()
    if (res.status === 0 && found && existsSync(found)) return found
  }
  throw new Error('Headless Chrome/Chromium binary not found. Pass --chrome <path> or set CHROME_BIN.')
}

function getFreePort() {
  return new Promise((res, rej) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      server.close(err => (err ? rej(err) : res(port)))
    })
    server.on('error', rej)
  })
}

function isolatedEnv(dshHome) {
  const env = {
    ...process.env,
    DSH_HOME: dshHome,
    DSH_AUTH_DIR: join(dshHome, 'auth'),
    NO_COLOR: '1',
  }
  delete env.DSH_PROFILE
  return env
}

function runDshSync(dshBin, args, dshHome, extra = {}) {
  const res = spawnSync(dshBin, args, {
    env: isolatedEnv(dshHome),
    encoding: 'utf8',
    ...extra,
  })
  if (res.error) throw res.error
  if (res.status !== 0) {
    throw new Error(`dsh ${args.join(' ')} failed (${res.status}): ${(res.stderr || res.stdout || '').trim()}`)
  }
  return res.stdout || ''
}

const ANSI_ESCAPE_RE = new RegExp(`${String.fromCodePoint(27)}\\[[0-9;]*m`, 'g')

function stripAnsi(str) {
  return str.replace(ANSI_ESCAPE_RE, '')
}

async function terminateProcessGroup(proc) {
  if (!proc?.pid) return
  const pid = proc.pid
  const signalGroup = (sig) => {
    if (process.platform !== 'win32') {
      try {
        process.kill(-pid, sig)
        return
      } catch {}
    }
    try {
      process.kill(pid, sig)
    } catch {}
  }
  const isAlive = () => {
    try {
      process.kill(pid, 0)
      return true
    } catch {
      return false
    }
  }
  signalGroup('SIGTERM')
  const deadline = Date.now() + 2000
  while (Date.now() < deadline) {
    if (!isAlive()) return
    await sleep(50)
  }
  signalGroup('SIGKILL')
  const killDeadline = Date.now() + 600
  while (Date.now() < killDeadline) {
    if (!isAlive()) return
    await sleep(40)
  }
}

async function removeTempDir(dirPath) {
  if (!dirPath || !existsSync(dirPath)) return
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      rmSync(dirPath, { recursive: true, force: true })
      if (!existsSync(dirPath)) return
    } catch {}
    await sleep(100)
  }
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl
    this.nextId = 0
    this.pending = new Map()
    this.exceptions = []
    this.ws = null
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl)
    await new Promise((res, rej) => {
      this.ws.addEventListener('open', res, { once: true })
      this.ws.addEventListener('error', rej, { once: true })
    })
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(String(event.data))
      if (msg.method === 'Runtime.exceptionThrown') {
        const desc = msg.params?.exceptionDetails?.exception?.description
          || msg.params?.exceptionDetails?.text
          || 'Uncaught runtime exception'
        this.exceptions.push(String(desc).slice(0, 240))
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { res, rej } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)))
        else res(msg.result)
      }
    })
    this.ws.addEventListener('close', () => {
      for (const { rej } of this.pending.values()) {
        rej(new Error('CDP WebSocket closed before response'))
      }
      this.pending.clear()
    })
  }

  send(method, params = {}) {
    const id = ++this.nextId
    return new Promise((res, rej) => {
      this.pending.set(id, { res, rej })
      this.ws.send(JSON.stringify({ id, method, params }))
    })
  }

  async evaluate(expression) {
    const result = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })
    if (result?.exceptionDetails) {
      const msg = result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Evaluation failed'
      throw new Error(msg)
    }
    return result?.result?.value
  }

  close() {
    try {
      this.ws?.close()
    } catch {}
  }
}

function buildAuditExpression({ surfaceId, viewportId, checkDock, checkDarkTokens }) {
  return `(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const docScrollWidth = document.documentElement.scrollWidth;
    const bodyScrollWidth = document.body.scrollWidth;
    const docOverflowPx = Math.max(0, docScrollWidth - vw);
    const bodyOverflowPx = Math.max(0, bodyScrollWidth - vw);

    function hasHorizontalClipAncestor(el) {
      let cur = el.parentElement;
      while (cur && cur !== document.documentElement) {
        const cs = getComputedStyle(cur);
        const ox = cs.overflowX;
        if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') {
          const r = cur.getBoundingClientRect();
          if (r.right <= vw + 2 && r.left >= -2) return true;
        }
        cur = cur.parentElement;
      }
      return false;
    }

    const viewportOverflows = [];
    const verticalSqueezes = [];
    const allElements = document.querySelectorAll('*');
    for (const el of allElements) {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0.5 || r.height <= 0.5) continue;
      if (r.right <= 0 || r.left >= vw) continue;

      if ((r.right > vw + 2 || r.left < -2) && !hasHorizontalClipAncestor(el)) {
        if (viewportOverflows.length < 15) {
          viewportOverflows.push({
            tag: el.tagName,
            cls: String(el.className || '').slice(0, 64),
            left: Math.round(r.left),
            right: Math.round(r.right),
            width: Math.round(r.width),
            text: (el.innerText || '').trim().slice(0, 40),
          });
        }
      }

      if (vw <= 480 && r.width < 40 && r.height > 160 && el.children.length === 0) {
        const compact = (el.textContent || '').replace(/\\s+/g, '');
        if (compact.length >= 10 && cs.writingMode === 'horizontal-tb' && verticalSqueezes.length < 10) {
          verticalSqueezes.push({
            tag: el.tagName,
            cls: String(el.className || '').slice(0, 64),
            width: Math.round(r.width),
            height: Math.round(r.height),
            text: compact.slice(0, 32),
          });
        }
      }
    }

    function extractVarCalls(rawValue) {
      const calls = [];
      let idx = 0;
      while (idx < rawValue.length) {
        const start = rawValue.indexOf('var(', idx);
        if (start === -1) break;
        let depth = 0;
        let end = -1;
        for (let i = start + 3; i < rawValue.length; i += 1) {
          const ch = rawValue[i];
          if (ch === '(') depth += 1;
          else if (ch === ')') {
            depth -= 1;
            if (depth === 0) {
              end = i;
              break;
            }
          }
        }
        if (end === -1) break;
        calls.push(rawValue.slice(start + 4, end));
        idx = end + 1;
      }
      return calls;
    }

    function splitTopLevelComma(inner) {
      let depth = 0;
      for (let i = 0; i < inner.length; i += 1) {
        const ch = inner[i];
        if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        else if (ch === ',' && depth === 0) {
          return [inner.slice(0, i).trim(), inner.slice(i + 1).trim()];
        }
      }
      return [inner.trim(), null];
    }

    function isVarExprGuaranteedInvalid(inner, cs, depthLeft) {
      if (depthLeft <= 0) return false;
      const [varName, fallback] = splitTopLevelComma(inner);
      if (!varName.startsWith('--')) return false;
      const resolved = cs.getPropertyValue(varName).trim();
      if (resolved.length > 0) return false;
      if (fallback === null) return true;
      if (fallback.length === 0) return false;
      const nestedCalls = extractVarCalls(fallback);
      if (nestedCalls.length === 0) return false;
      return nestedCalls.some(nc => isVarExprGuaranteedInvalid(nc, cs, depthLeft - 1));
    }

    const iacvtViolations = [];
    const seenIacvt = new Set();
    let scannedSheets = 0;
    let scannedRules = 0;

    function scanRuleList(rules) {
      for (const rule of rules || []) {
        if (rule.type === 1) {
          scannedRules += 1;
          const style = rule.style;
          for (let i = 0; i < style.length; i += 1) {
            const prop = style[i];
            if (prop.startsWith('--')) continue;
            const val = style.getPropertyValue(prop);
            if (!val || !val.includes('var(')) continue;
            const varCalls = extractVarCalls(val);
            if (varCalls.length === 0) continue;
            let els = [];
            try {
              els = [...document.querySelectorAll(rule.selectorText)].slice(0, 4);
            } catch {}
            for (const el of els) {
              const cs = getComputedStyle(el);
              for (const call of varCalls) {
                if (isVarExprGuaranteedInvalid(call, cs, 4)) {
                  const key = rule.selectorText + '|' + prop + '|' + call;
                  if (!seenIacvt.has(key) && iacvtViolations.length < 20) {
                    seenIacvt.add(key);
                    iacvtViolations.push({
                      selector: rule.selectorText.slice(0, 90),
                      property: prop,
                      expr: 'var(' + call.slice(0, 64) + ')',
                      tag: el.tagName,
                      cls: String(el.className || '').slice(0, 64),
                    });
                  }
                }
              }
            }
          }
        } else if (rule.cssRules) {
          if (rule.type === 4 && rule.conditionText && !window.matchMedia(rule.conditionText).matches) {
            continue;
          }
          scanRuleList(rule.cssRules);
        }
      }
    }

    for (const sheet of document.styleSheets) {
      try {
        scanRuleList(sheet.cssRules);
        scannedSheets += 1;
      } catch {}
    }

    const coreTokens = ${JSON.stringify(CORE_THEME_TOKENS)};
    const bodyCs = getComputedStyle(document.body);
    const missingLightTokens = coreTokens.filter(tok => !bodyCs.getPropertyValue(tok).trim());
    let missingDarkTokens = [];
    let darkThemeDiffers = true;
    if (${JSON.stringify(checkDarkTokens)}) {
      const lightBg = bodyCs.getPropertyValue('--dsw-alias-bg-base').trim();
      const hadDark = document.body.hasAttribute('data-ds-dark-theme');
      const prevDark = document.body.getAttribute('data-ds-dark-theme');
      document.body.setAttribute('data-ds-dark-theme', '');
      const darkCs = getComputedStyle(document.body);
      missingDarkTokens = coreTokens.filter(tok => !darkCs.getPropertyValue(tok).trim());
      const darkBg = darkCs.getPropertyValue('--dsw-alias-bg-base').trim();
      darkThemeDiffers = Boolean(lightBg && darkBg && lightBg !== darkBg);
      if (hadDark) document.body.setAttribute('data-ds-dark-theme', prevDark ?? '');
      else document.body.removeAttribute('data-ds-dark-theme');
    }

    const dockChecks = [];
    if (${JSON.stringify(checkDock)}) {
      const dockEls = [...document.querySelectorAll('[class*="dock"]')].filter(el => {
        const cls = String(el.className || '');
        return /(?:^|\\s|_|-)[dD]ock(?:$|\\s|_|-)/.test(cls);
      });
      for (const dock of dockEls.slice(0, 4)) {
        const cs = getComputedStyle(dock);
        const r = dock.getBoundingClientRect();
        const maxWidth = cs.maxWidth;
        const boxSizing = cs.boxSizing;
        const varVal = cs.getPropertyValue('--dsh-composer-card-max-width').trim();
        const ok = boxSizing === 'border-box'
          && maxWidth !== 'none'
          && maxWidth !== '0px'
          && varVal.length > 0
          && r.width <= vw + 1
          && r.right <= vw + 1;
        dockChecks.push({
          cls: String(dock.className || '').slice(0, 64),
          boxSizing,
          maxWidth,
          composerCardMaxWidth: varVal,
          width: Math.round(r.width),
          ok,
        });
      }
    }

    const headingText = [...document.querySelectorAll('h1, h2, [role="heading"]')]
      .map(el => (el.innerText || '').trim())
      .filter(Boolean)
      .slice(0, 3);

    return {
      surfaceId: ${JSON.stringify(surfaceId)},
      viewportId: ${JSON.stringify(viewportId)},
      viewport: { vw, vh },
      domNodeCount: allElements.length,
      scannedSheets,
      scannedRules,
      docScrollWidth,
      bodyScrollWidth,
      docOverflowPx,
      bodyOverflowPx,
      viewportOverflows,
      verticalSqueezes,
      iacvtViolations,
      missingLightTokens,
      missingDarkTokens,
      darkThemeDiffers,
      dockChecks,
      headingText,
    };
  })()`
}

async function waitForStableFrame(cdp, settleMs = 250) {
  await cdp.evaluate(
    'new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res(true))))',
  )
  await sleep(settleMs)
}

async function setViewport(cdp, vp) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: vp.deviceScaleFactor,
    mobile: vp.mobile,
  })
  await waitForStableFrame(cdp, 220)
}

async function clickSidebarButton(cdp, labels) {
  const res = await cdp.evaluate(`(() => {
    const targets = ${JSON.stringify(labels)};
    const buttons = [...document.querySelectorAll('button')];
    const match = buttons.find(btn => {
      const r = btn.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const txt = (btn.innerText || '').trim();
      return targets.some(t => txt === t || txt.includes(t));
    });
    if (!match) {
      return {
        clicked: false,
        available: buttons
          .map(b => (b.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 32))
          .filter(Boolean)
          .slice(0, 20),
      };
    }
    match.click();
    return { clicked: true, label: (match.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 40) };
  })()`)
  if (res?.clicked) await waitForStableFrame(cdp, 450)
  return res
}

function evaluateSurfaceResult(check) {
  const failures = []
  if (check.docOverflowPx > 1) {
    failures.push(`documentElement.scrollWidth (${check.docScrollWidth}) > innerWidth (${check.viewport.vw})`)
  }
  if (check.bodyOverflowPx > 1) {
    failures.push(`body.scrollWidth (${check.bodyScrollWidth}) > innerWidth (${check.viewport.vw})`)
  }
  if (check.viewportOverflows.length > 0) {
    const sample = check.viewportOverflows[0]
    failures.push(
      `${check.viewportOverflows.length} visible element(s) overflow viewport (e.g. ${sample.tag}.${sample.cls} right=${sample.right} > ${check.viewport.vw})`,
    )
  }
  if (check.verticalSqueezes.length > 0) {
    const sample = check.verticalSqueezes[0]
    failures.push(
      `${check.verticalSqueezes.length} narrow vertical-squeeze block(s) detected (e.g. ${sample.tag}.${sample.cls} ${sample.width}x${sample.height}px "${sample.text}")`,
    )
  }
  if (check.iacvtViolations.length > 0) {
    const sample = check.iacvtViolations[0]
    failures.push(
      `${check.iacvtViolations.length} CSS IACVT violation(s) (e.g. ${sample.selector} -> ${sample.property}: ${sample.expr})`,
    )
  }
  if (check.missingLightTokens.length > 0) {
    failures.push(`missing light theme tokens: ${check.missingLightTokens.join(', ')}`)
  }
  if (check.missingDarkTokens.length > 0) {
    failures.push(`missing dark theme tokens: ${check.missingDarkTokens.join(', ')}`)
  }
  if (!check.darkThemeDiffers) {
    failures.push('dark theme toggle [data-ds-dark-theme] did not change --dsw-alias-bg-base')
  }
  for (const dock of check.dockChecks) {
    if (!dock.ok) {
      failures.push(
        `composer dock IACVT/geometry failure on .${dock.cls} (boxSizing=${dock.boxSizing}, maxWidth=${dock.maxWidth}, var=${dock.composerCardMaxWidth || '<empty>'}, width=${dock.width})`,
      )
    }
  }
  return failures
}

async function runSelfTestFaultInjection(cdp) {
  await setViewport(cdp, VIEWPORTS[1])
  await cdp.evaluate(`(() => {
    const style = document.createElement('style');
    style.id = '__dsh_geom_selftest_style__';
    style.textContent = \`
      #__dsh_geom_selftest_iacvt__ {
        --dsh-selftest-reset: initial;
        max-width: var(--dsh-selftest-reset);
        width: 120px;
        height: 24px;
      }
      #__dsh_geom_selftest_overflow__ {
        position: fixed;
        top: 10px;
        left: 0;
        width: 680px;
        height: 24px;
      }
    \`;
    document.head.appendChild(style);
    const iacvtEl = document.createElement('div');
    iacvtEl.id = '__dsh_geom_selftest_iacvt__';
    iacvtEl.textContent = 'selftest';
    const ovEl = document.createElement('div');
    ovEl.id = '__dsh_geom_selftest_overflow__';
    ovEl.textContent = 'overflow';
    document.body.appendChild(iacvtEl);
    document.body.appendChild(ovEl);
    return true;
  })()`)
  await waitForStableFrame(cdp, 150)
  const injected = await cdp.evaluate(
    buildAuditExpression({
      surfaceId: 'self-test-fault',
      viewportId: 'narrow',
      checkDock: false,
      checkDarkTokens: false,
    }),
  )
  await cdp.evaluate(`(() => {
    document.getElementById('__dsh_geom_selftest_style__')?.remove();
    document.getElementById('__dsh_geom_selftest_iacvt__')?.remove();
    document.getElementById('__dsh_geom_selftest_overflow__')?.remove();
    return true;
  })()`)
  const caughtIacvt = injected.iacvtViolations.some(v => v.selector.includes('__dsh_geom_selftest_iacvt__'))
  const caughtOverflow = injected.viewportOverflows.some(v => v.width >= 600)
  return {
    ok: caughtIacvt && caughtOverflow,
    caughtIacvt,
    caughtOverflow,
  }
}

function printHumanReport(report) {
  console.log(
    `dsh-plugins viewport geometry & IACVT gate | plugins=${report.plugins.length} | surfaces=${report.checks.length} | wall=${report.wallTimeMs}ms | status=${report.ok ? 'PASS' : 'FAIL'}`,
  )
  console.log(
    'Surface@Viewport'.padEnd(28)
    + 'Size'.padStart(10)
    + 'DocOv'.padStart(7)
    + 'ElOv'.padStart(6)
    + 'Sqz'.padStart(5)
    + 'IACVT'.padStart(7)
    + 'Sheets'.padStart(8)
    + '  Status',
  )
  for (const row of report.checks) {
    const label = `${row.surfaceId}@${row.viewportId}`
    const size = `${row.viewport.vw}x${row.viewport.vh}`
    const status = row.failures.length === 0 ? 'PASS' : `FAIL (${row.failures.length})`
    console.log(
      label.padEnd(28)
      + size.padStart(10)
      + String(row.docOverflowPx).padStart(7)
      + String(row.viewportOverflows.length).padStart(6)
      + String(row.verticalSqueezes.length).padStart(5)
      + String(row.iacvtViolations.length).padStart(7)
      + String(row.scannedSheets).padStart(8)
      + `  ${status}`,
    )
    for (const msg of row.failures) {
      console.error(`  - ${label}: ${msg}`)
    }
  }
  if (report.selfTest) {
    console.log(
      `Self-test fault injection: ${report.selfTest.ok ? 'PASS' : 'FAIL'} (iacvt=${report.selfTest.caughtIacvt}, overflow=${report.selfTest.caughtOverflow})`,
    )
  }
  if (report.globalFailures.length > 0) {
    for (const msg of report.globalFailures) {
      console.error(`  - [GLOBAL] ${msg}`)
    }
  }
}

async function main() {
  const wallStart = performance.now()
  const options = parseArgs(process.argv.slice(2))
  const chromeBin = resolveChromeBinary(options.chromeBin)

  for (const pkg of options.plugins) {
    const pkgDir = join(ROOT, 'packages', pkg)
    if (!existsSync(join(pkgDir, 'package.json'))) {
      throw new Error(`Unknown plugin package "${pkg}" (missing packages/${pkg}/package.json)`)
    }
  }

  const tmpBase = mkdtempSync(join(tmpdir(), 'dsh-viewport-geom-'))
  const dshHome = join(tmpBase, 'dsh-home')
  const chromeProfile = join(tmpBase, 'chrome-profile')
  mkdirSync(dshHome, { recursive: true })
  mkdirSync(chromeProfile, { recursive: true })

  let dshProc = null
  let chromeProc = null
  let cdp = null
  let cleanedUp = false

  async function cleanup() {
    if (cleanedUp) return
    cleanedUp = true
    try {
      cdp?.close()
    } catch {}
    await Promise.all([terminateProcessGroup(chromeProc), terminateProcessGroup(dshProc)])
    await removeTempDir(tmpBase)
  }

  const onSignal = (sig, code) => {
    void cleanup().finally(() => {
      process.stderr.write(`Received ${sig}, cleaned up isolated processes and temp dir.\n`)
      process.exit(code)
    })
  }
  process.once('SIGINT', () => onSignal('SIGINT', 130))
  process.once('SIGTERM', () => onSignal('SIGTERM', 143))
  process.once('SIGHUP', () => onSignal('SIGHUP', 129))

  try {
    const [port, cdpPort] = await Promise.all([
      options.port > 0 ? Promise.resolve(options.port) : getFreePort(),
      options.cdpPort > 0 ? Promise.resolve(options.cdpPort) : getFreePort(),
    ])

    const profile = 'geom'
    const dumped = runDshSync(
      options.dshBin,
      ['--profile', profile, '--from-default-profile', 'web', '--dump-config'],
      dshHome,
    )
    const authUser = 'geomcheck'
    let authPass = null
    if (/authentication-session/.test(dumped)) {
      authPass = `Geom!${randomBytes(12).toString('base64url')}`
      runDshSync(
        options.dshBin,
        ['auth', 'set-user', authUser, '--password-stdin', '--data-dir', join(dshHome, 'auth')],
        dshHome,
        { input: `${authPass}\n` },
      )
    }

    const linkArgs = options.plugins.map(p => `link:${join(ROOT, 'packages', p)}`)
    runDshSync(options.dshBin, ['plugin', '--profile', profile, 'add', ...linkArgs], dshHome)

    dshProc = spawn(
      options.dshBin,
      ['--profile', profile, '--host', '127.0.0.1', '--port', String(port), '--no-open'],
      {
        cwd: ROOT,
        env: isolatedEnv(dshHome),
        detached: process.platform !== 'win32',
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )

    let dshLogs = ''
    dshProc.stdout.on('data', chunk => {
      dshLogs += chunk.toString('utf8')
    })
    dshProc.stderr.on('data', chunk => {
      dshLogs += chunk.toString('utf8')
    })

    let readyUrl = ''
    const startDeadline = Date.now() + options.timeoutMs
    while (Date.now() < startDeadline) {
      if (dshProc.exitCode !== null) {
        throw new Error(`Isolated dsh exited early (${dshProc.exitCode}):\n${dshLogs.slice(-1500)}`)
      }
      const clean = stripAnsi(dshLogs)
      const match = clean.match(/(?:^|\r?\n)dsh web:\s+(https?:\/\/127\.0\.0\.1:\d+(?:\/[^\s]*)?)\s*\r?\n/)
        || clean.match(/(?:^|\s)(https?:\/\/127\.0\.0\.1:\d+\/\?token=\S+)\s*\r?\n/)
      if (match) {
        readyUrl = match[1]
        break
      }
      await sleep(100)
    }
    if (!readyUrl) {
      throw new Error(`Isolated dsh did not become ready within ${options.timeoutMs}ms:\n${dshLogs.slice(-1500)}`)
    }

    const baseUrl = new URL(readyUrl).origin
    let cookiePairs = []
    if (new URL(readyUrl).searchParams.has('token')) {
      const resp = await fetch(readyUrl, { redirect: 'manual' })
      cookiePairs = (resp.headers.getSetCookie?.() || [resp.headers.get('set-cookie')].filter(Boolean))
        .map(c => c.split(';')[0].trim())
    } else if (authPass) {
      const resp = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { origin: baseUrl, 'content-type': 'application/json' },
        body: JSON.stringify({ username: authUser, password: authPass }),
        redirect: 'manual',
      })
      if (resp.status >= 400) {
        throw new Error(`Isolated auth login failed (${resp.status}): ${await resp.text()}`)
      }
      cookiePairs = (resp.headers.getSetCookie?.() || [resp.headers.get('set-cookie')].filter(Boolean))
        .map(c => c.split(';')[0].trim())
    }
    const cookieHeader = cookiePairs.join('; ')

    if (options.plugins.includes('task-board')) {
      try {
        const tbRes = await fetch(`${baseUrl}/task-board/state`, { headers: { cookie: cookieHeader } })
        if (tbRes.ok) {
          const tb = await tbRes.json()
          const projId = tb?.projects?.[0]?.id
          if (projId) {
            await fetch(`${baseUrl}/task-board/tasks`, {
              method: 'POST',
              headers: { cookie: cookieHeader, origin: baseUrl, 'content-type': 'application/json' },
              body: JSON.stringify({
                projectId: projId,
                title: 'Viewport geometry verification seed task with long wrapping title for 420px narrow check',
                priority: 'high',
              }),
            })
          }
        }
      } catch {}
    }

    chromeProc = spawn(
      chromeBin,
      [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-extensions',
        '--disable-background-networking',
        `--user-data-dir=${chromeProfile}`,
        `--remote-debugging-port=${cdpPort}`,
        'about:blank',
      ],
      {
        detached: process.platform !== 'win32',
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    )

    let target = null
    const cdpDeadline = Date.now() + 15_000
    while (Date.now() < cdpDeadline) {
      if (chromeProc.exitCode !== null) {
        throw new Error(`Headless Chrome exited early (${chromeProc.exitCode})`)
      }
      try {
        const resp = await fetch(`http://127.0.0.1:${cdpPort}/json`)
        const list = await resp.json()
        const page = list.find(t => t.type === 'page' && t.webSocketDebuggerUrl)
        if (page) {
          target = page
          break
        }
      } catch {}
      await sleep(100)
    }
    if (!target) {
      throw new Error('Headless Chrome CDP target did not become ready within 15s')
    }

    cdp = new CdpClient(target.webSocketDebuggerUrl)
    await cdp.connect()
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    await cdp.send('Network.enable')

    for (const pair of cookiePairs) {
      const eq = pair.indexOf('=')
      if (eq > 0) {
        await cdp.send('Network.setCookie', {
          name: pair.slice(0, eq),
          value: pair.slice(eq + 1),
          url: baseUrl,
        })
      }
    }

    await setViewport(cdp, VIEWPORTS[0])
    await cdp.send('Page.navigate', { url: `${baseUrl}/` })

    const hydrateDeadline = Date.now() + 15_000
    let bootEntries = []
    while (Date.now() < hydrateDeadline) {
      const snap = await cdp.evaluate(`(() => ({
        ready: document.readyState,
        boot: (globalThis.__DSH_BOOT__?.entries || []).map(e => e.id),
        buttons: document.querySelectorAll('button').length,
      }))()`)
      if (snap?.ready === 'complete' && snap.buttons >= 4 && snap.boot.length > 0) {
        bootEntries = snap.boot
        break
      }
      await sleep(150)
    }
    await waitForStableFrame(cdp, 600)

    const globalFailures = []
    for (const pkg of options.plugins) {
      if (existsSync(join(ROOT, 'packages', pkg, 'lib', 'client.js'))) {
        const expectedId = `dsh-${pkg}`
        if (!bootEntries.includes(expectedId)) {
          globalFailures.push(`mounted plugin "${expectedId}" missing from __DSH_BOOT__.entries`)
        }
      }
    }

    const activeSurfaces = SURFACE_SPECS.filter(s => !s.plugin || options.plugins.includes(s.plugin))
    const checks = []
    let moreExpanded = false

    for (const surface of activeSurfaces) {
      if (surface.panelLabels) {
        await setViewport(cdp, VIEWPORTS[0])
        if (surface.expandMore && !moreExpanded) {
          const expandRes = await clickSidebarButton(cdp, ['更多面板', 'More panels'])
          moreExpanded = Boolean(expandRes?.clicked)
        }
        const navRes = await clickSidebarButton(cdp, surface.panelLabels)
        if (!navRes?.clicked) {
          globalFailures.push(
            `could not navigate to surface "${surface.id}" via sidebar labels [${surface.panelLabels.join(', ')}]`,
          )
          continue
        }
      }

      for (const vp of VIEWPORTS) {
        await setViewport(cdp, vp)
        const result = await cdp.evaluate(
          buildAuditExpression({
            surfaceId: surface.id,
            viewportId: vp.id,
            checkDock: surface.id === 'chat',
            checkDarkTokens: surface.id === 'chat' && vp.id === 'desktop',
          }),
        )
        const failures = evaluateSurfaceResult(result)
        if (surface.id === 'chat' && result.dockChecks.length === 0) {
          failures.push('composer .dock element not found in chat surface')
        }
        checks.push({ ...result, failures })
      }
    }

    let selfTest = null
    if (options.selfTest) {
      selfTest = await runSelfTestFaultInjection(cdp)
      if (!selfTest.ok) {
        globalFailures.push(
          `self-test failed to detect injected faults (iacvt=${selfTest.caughtIacvt}, overflow=${selfTest.caughtOverflow})`,
        )
      }
    }

    if (cdp.exceptions.length > 0) {
      globalFailures.push(`${cdp.exceptions.length} uncaught page exception(s): ${cdp.exceptions[0]}`)
    }

    const wallTimeMs = Math.round(performance.now() - wallStart)
    const failedChecks = checks.filter(c => c.failures.length > 0).length
    const ok = failedChecks === 0 && globalFailures.length === 0

    const report = {
      ok,
      wallTimeMs,
      plugins: options.plugins,
      bootPluginCount: bootEntries.filter(id => !id.startsWith('@deepseek-ai/')).length,
      checks,
      selfTest,
      pageExceptions: cdp.exceptions,
      globalFailures,
    }

    if (options.json) {
      console.log(JSON.stringify(report, null, 2))
    } else {
      printHumanReport(report)
    }

    if (!ok) process.exitCode = 1
  } finally {
    await cleanup()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error))
  process.exit(1)
})
