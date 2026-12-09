export const SKILL_NAME = 'canvas'
export const SKILL_DESCRIPTION = 'Author live interactive .canvas.tsx React apps, .canvas.html prototypes, and .canvas.svg graphics with DSH-aligned native UI primitives, host-native previews/confirmations, live workspace/bot data binding, and persistent state.'
export const SKILL_WHEN_TO_USE = 'Use when Canvas mode is enabled for the session and the user would benefit from a standalone visual artifact, live dashboard, or interactive tool beside the chat.'

export const STARTER_TEMPLATE = `import {
  BarChart,
  Button,
  Card,
  CardBody,
  CardHeader,
  Grid,
  H1,
  Pill,
  Row,
  SegmentedControl,
  Stack,
  Stat,
  StateDot,
  Text,
  useCanvasAction,
  useCanvasHostBridge,
  useCanvasState,
} from 'dsh/canvas'

const METRICS = [
  { label: 'Mon', requests: 1240, errors: 14 },
  { label: 'Tue', requests: 1580, errors: 11 },
  { label: 'Wed', requests: 1490, errors: 19 },
  { label: 'Thu', requests: 1820, errors: 9 },
  { label: 'Fri', requests: 2110, errors: 12 },
]

export default function StarterCanvas() {
  const [metric, setMetric] = useCanvasState<'requests' | 'errors'>('metric', 'requests')
  const dispatch = useCanvasAction()
  const bridge = useCanvasHostBridge()
  const totalRequests = METRICS.reduce((sum, row) => sum + row.requests, 0)
  const totalErrors = METRICS.reduce((sum, row) => sum + row.errors, 0)
  const errorRate = ((totalErrors / totalRequests) * 100).toFixed(2)

  return (
    <Stack gap={16}>
      <Row justify="space-between" wrap>
        <Stack gap={4}>
          <Row gap={8} align="center">
            <H1>Workspace Canvas</H1>
            <StateDot state="done" label="Live" />
          </Row>
          <Text tone="secondary" size="small">
            Edit this .canvas.tsx file on disk or ask the agent to build a custom interactive view.
          </Text>
        </Stack>
        <Row gap={8} wrap>
          <SegmentedControl
            value={metric}
            onChange={setMetric}
            items={[
              { value: 'requests', label: 'Requests' },
              { value: 'errors', label: 'Errors' },
            ]}
          />
          <Button
            size="sm"
            variant="ghost"
            onClick={() => bridge.inspectJson({ metric, totalRequests, totalErrors, rows: METRICS }, 'Sample Metrics')}
          >
            Inspect JSON
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => dispatch({ type: 'askInChat', prompt: 'Update this canvas with real metrics from the current repository.' })}
          >
            Ask in chat
          </Button>
        </Row>
      </Row>

      <Grid columns={3} gap={12}>
        <Card>
          <CardBody>
            <Stat label="Total Requests" value={totalRequests.toLocaleString()} detail="5-day sample" />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <Stat label="Errors" value={totalErrors} detail="HTTP 5xx" tone="warning" />
          </CardBody>
        </Card>
        <Card>
          <CardBody>
            <Stat label="Error Rate" value={\`\${errorRate}%\`} detail="Target < 1.0%" tone="positive" />
          </CardBody>
        </Card>
      </Grid>

      <Card>
        <CardHeader
          title={metric === 'requests' ? 'Daily Request Volume' : 'Daily Error Volume'}
          trailing={<Pill tone={metric === 'requests' ? 'info' : 'warning'}>{metric}</Pill>}
        />
        <CardBody>
          <BarChart
            data={METRICS}
            series={[{ key: metric, label: metric === 'requests' ? 'Requests' : 'Errors', tone: metric === 'requests' ? 'primary' : 'negative' }]}
            xLabel="Day"
            yLabel={metric === 'requests' ? 'Requests (count)' : 'Errors (count)'}
            caption="Source: Starter sample data"
          />
        </CardBody>
      </Card>
    </Stack>
  )
}
`

export const REPO_RADAR_TEMPLATE = `import React from 'react'
import { GitBranch, Play, RefreshCw, Terminal } from 'lucide-react'
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  DocumentLink,
  EmptyState,
  Grid,
  H1,
  KeyValue,
  Pill,
  Row,
  Stack,
  Stat,
  StateDot,
  Table,
  Text,
  useCanvasAction,
  useCanvasHostBridge,
  useHostData,
} from 'dsh/canvas'

export default function RepoRadar() {
  const git = useHostData('git')
  const schedules = useHostData('schedules')
  const dispatch = useCanvasAction()
  const bridge = useCanvasHostBridge()
  const info = git.data

  return (
    <Stack gap={16}>
      <Row justify="space-between" wrap>
        <Stack gap={4}>
          <Row gap={8} align="center">
            <GitBranch size={18} />
            <H1>Repository Radar</H1>
          </Row>
          <Text tone="secondary" size="small">Live git status, worktrees, and active DSH schedules.</Text>
        </Stack>
        <Button size="sm" variant="secondary" onClick={() => { git.refresh(); schedules.refresh(); bridge.showToast('Refreshed repository data') }}>
          <RefreshCw size={13} /> Refresh
        </Button>
      </Row>

      <Grid columns={3} gap={12}>
        <Card><CardBody><Stat label="Branch" value={info?.branch || 'n/a'} /></CardBody></Card>
        <Card><CardBody><Stat label="Uncommitted" value={info?.dirtyCount ?? 0} tone={(info?.dirtyCount ?? 0) > 0 ? 'warning' : 'positive'} /></CardBody></Card>
        <Card><CardBody><Stat label="Worktrees" value={info?.worktrees.length ?? 0} /></CardBody></Card>
      </Grid>

      <Card>
        <CardHeader title="Changed Files" trailing={<Terminal size={15} />} />
        <CardBody>
          {!info?.files.length ? (
            <EmptyState icon="CheckCircle2" title="Working tree clean" description="No uncommitted changes detected." />
          ) : (
            <Table
              rows={info.files.map((f, idx) => ({ id: idx, status: f.status, path: f.path }))}
              columns={[
                { key: 'status', label: 'Status', mono: true },
                {
                  key: 'path',
                  label: 'Path',
                  render: (_value, row) => <DocumentLink path={row.path} />,
                },
              ]}
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Active Schedules" />
        <CardBody>
          {!(schedules.data?.length) ? (
            <Text tone="secondary" size="small">No schedules configured.</Text>
          ) : (
            <KeyValue
              columns={2}
              items={schedules.data.map(task => ({
                key: task.id,
                label: task.title,
                value: (
                  <Row justify="space-between" align="center">
                    <Row gap={6} align="center">
                      <StateDot state={task.status === 'active' ? 'ongoing' : 'idle'} />
                      <Pill tone={task.status === 'active' ? 'success' : 'neutral'}>{task.scheduledAtLocal || task.status}</Pill>
                    </Row>
                    <Button size="sm" variant="ghost" onClick={() => dispatch({ type: 'triggerSchedule', taskId: task.id })}>
                      <Play size={12} /> Run
                    </Button>
                  </Row>
                ),
              }))}
            />
          )}
        </CardBody>
      </Card>
    </Stack>
  )
}
`

export const HTML_PROTOTYPE_TEMPLATE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Interactive HTML Artifact</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; margin: 0; padding: 24px; background: var(--cv-bg, #111318); color: var(--cv-text, #eceff4); }
    .card { max-width: 680px; margin: 0 auto; padding: 20px; border-radius: 12px; background: var(--cv-surface, #171a21); border: 1px solid var(--cv-border, rgba(255,255,255,0.12)); }
    button { margin-top: 12px; padding: 8px 14px; border-radius: 8px; border: none; background: var(--cv-accent, #4f8ff7); color: #fff; cursor: pointer; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Interactive HTML Artifact</h1>
    <p>Edit this <code>.canvas.html</code> file to build self-contained offline HTML/CSS/JS prototypes.</p>
    <button id="btn">Clicked 0 times</button>
  </div>
  <script>
    let count = 0
    const btn = document.getElementById('btn')
    btn.addEventListener('click', () => {
      count += 1
      btn.textContent = 'Clicked ' + count + ' times'
    })
  </script>
</body>
</html>
`

export const SVG_STARTER_TEMPLATE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 320" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif">
  <title>System Flow Diagram</title>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M0 0 L10 5 L0 10 Z" fill="#8b95a7" />
    </marker>
  </defs>
  <rect width="640" height="320" rx="16" fill="#111318" />
  <text x="32" y="48" font-size="20" font-weight="600" fill="#eceff4">System Flow</text>
  <text x="32" y="72" font-size="13" fill="#8b95a7">Edit this .canvas.svg file to sketch offline vector diagrams.</text>
  <g font-size="14" font-weight="600" text-anchor="middle">
    <rect x="40" y="140" width="140" height="64" rx="10" fill="#171a21" stroke="#4f8ff7" stroke-width="1.5" />
    <text x="110" y="177" fill="#eceff4">Client</text>
    <rect x="250" y="140" width="140" height="64" rx="10" fill="#171a21" stroke="#3fb950" stroke-width="1.5" />
    <text x="320" y="177" fill="#eceff4">API Server</text>
    <rect x="460" y="140" width="140" height="64" rx="10" fill="#171a21" stroke="#d29922" stroke-width="1.5" />
    <text x="530" y="177" fill="#eceff4">Database</text>
  </g>
  <g stroke="#8b95a7" stroke-width="1.5" fill="none">
    <line x1="180" y1="172" x2="246" y2="172" marker-end="url(#arrow)" />
    <line x1="390" y1="172" x2="456" y2="172" marker-end="url(#arrow)" />
  </g>
  <g font-size="12" fill="#8b95a7" text-anchor="middle">
    <text x="215" y="160">HTTPS</text>
    <text x="425" y="160">SQL</text>
  </g>
  <text x="32" y="288" font-size="12" fill="#5c6575">Nodes, arrows, and labels are plain SVG elements.</text>
</svg>
`

export const CANVAS_TEMPLATES = [
  { id: 'starter', title: 'Workspace Metrics', kind: 'react', slug: 'overview', description: 'Starter dashboard with charts, stats, and persistent state.', source: STARTER_TEMPLATE },
  { id: 'repo-radar', title: 'Repository Radar', kind: 'react', slug: 'repo-radar', description: 'Live Git status, worktrees, and DSH schedules for the current repo.', source: REPO_RADAR_TEMPLATE },
  { id: 'html-prototype', title: 'HTML Artifact Prototype', kind: 'html', slug: 'prototype', description: 'Self-contained offline .canvas.html interactive prototype.', source: HTML_PROTOTYPE_TEMPLATE },
  { id: 'svg-starter', title: 'Vector Diagram', kind: 'svg', slug: 'diagram', description: 'Standalone offline .canvas.svg vector diagram.', source: SVG_STARTER_TEMPLATE },
]

export const SKILL_CONTENT = `# DSH Canvas Authoring Guide

Start with the answer the user came for, in their language. For “which tasks are blocked?”, show the tasks and their blockers before offering filters. Use workspace data. If the source is missing, say what is missing instead of inventing chart values. Label sample data in a requested mockup.

Make the first view readable in a narrow sidebar. Show chart values without requiring hover. Leave editors closed until the user chooses to edit.

## Choose the format
- \`.canvas.tsx\`: React app for live data, working filters, or persistent controls.
- \`.canvas.html\`: Self-contained offline HTML/CSS/JS prototype (no external script tags or network calls).
- \`.canvas.svg\`: Static vector diagram (no inline scripts or event handlers). For a board of movable screenshots and annotations, use Memorial spatial boards (\`~/.dsh/fs/memorials/<id>/board.json\`) instead.

## Imports & Sandbox Rules (.canvas.tsx)
1. Allowed imports: \`'dsh/canvas'\`, \`'react'\`, and \`'lucide-react'\` (curated offline icon set).
2. Must \`export default function MyCanvas() { ... }\`.
3. Forbidden: \`fetch\`, \`XMLHttpRequest\`, \`WebSocket\`, \`EventSource\`, \`eval\`, \`Function\`, \`Worker\`, dynamic \`import()\`, \`require()\`.
4. Author or revise canvases by editing workspace files directly (\`.dsh/canvases/<slug>.canvas.{tsx,html,svg}\` or any workspace subdirectory up to depth 4, preferring targeted \`edit\` over full-file \`write\`) or via \`canvas_write\` when enabled. After saving, host compiles synchronously and refreshes \`.dsh/canvases/.meta/<key>/diagnostics.json\` (look up \`<key>\` by relative path in \`.dsh/canvases/.meta/index.json\`); confirm \`ok: true\` and \`errorCount: 0\`, since a previous preview can remain visible when the new source fails to compile. Use \`canvas_check\` (for example \`tools.canvas_check({ source })\` in \`codemode\`) for dry-run checks without modifying disk. On revision, reuse the same path and keep state keys for unchanged controls.

## Live Data Hooks (0-token reactive updates)
- \`useCanvasFile(uri, { parse?: 'auto' | 'json' | 'text' | 'markdown' | 'lines' })\`
- \`useCanvasGlob(pattern, { parse?, frontmatter?, limit? })\`
  - Allowed URI schemes: \`workspace://<relPath>\` and \`bots://<relPath>\` (\`~/.dsh/bots/\`).
  - Host watches subscribed directories and pushes updates automatically whenever files change on disk.
- \`useHostData('sessions' | 'schedules' | 'git')\`
  - Live DSH sessions, scheduled tasks, and workspace Git status/worktrees.
- \`useCanvasState(key, defaultValue)\` persists UI state across reloads; read it from \`.dsh/canvases/.meta/<key>/state.json\` (look up \`<key>\` in \`.dsh/canvases/.meta/index.json\`) or via \`canvas_state\`.

## Host Native Bridge (\`useCanvasHostBridge()\`)
Prefer the typed host bridge for native DSH overlays and viewers (runs in the host UI while keeping the canvas sandboxed):
- \`bridge.previewDocument(path, { line?, column?, destination?: 'sidebar' | 'float' })\`: open workspace files (code, Markdown, PDF, Office, images) in DSH's native Document Preview pane.
- \`bridge.previewImage(src, alt?)\`: open a \`data:image/\` or \`https://\` image in DSH's native \`ImageLightbox\`.
- \`bridge.inspectJson(data, title?)\`: open any structured object/array in DSH's native collapsible \`JsonTree\` modal.
- \`bridge.showToast(text, tone?: 'success' | 'warning' | 'info')\`: display a native DSH \`Toast\` notification.
- \`await bridge.confirm({ title, description, acknowledgeLabel?, confirmLabel? })\`: show DSH's native \`RiskConfirmation\` dialog and resolve to \`true\` / \`false\` before executing sensitive local or host operations.

## Host Actions (\`useCanvasAction()\`)
- \`{ type: 'openFile' | 'previewDocument', path, line?, column?, destination?: 'sidebar' | 'float' }\`
- \`{ type: 'previewImage', src, alt? }\`
- \`{ type: 'showToast', text, tone?: 'success' | 'warning' | 'info' }\`
- \`{ type: 'inspectJson', title?, data }\`
- \`{ type: 'confirmAction', title, description, acknowledgeLabel?, confirmLabel? }\`
- \`{ type: 'askInChat', prompt }\`
- \`{ type: 'copyText', text }\`
- \`{ type: 'patchData', uri, mode?: 'merge' | 'replace' | 'upsertItem' | 'removeItem', ... }\` (writes allowed only under \`bots://<bot>/ledger/*.{json,md}\` or \`workspace://.dsh/canvas-data/*.{json,md}\`)
- \`{ type: 'sendToSession', sessionId, prompt, mode?: 'queue' | 'steer' }\`
- \`{ type: 'triggerSchedule', taskId }\`
- \`{ type: 'openCanvas', path }\`

## DSH-Aligned Native Components & Styling
Always compose with \`dsh/canvas\` components instead of hand-rolling raw HTML controls or ad-hoc CSS:
- **Layout & Multi-Pane**: \`Stack\`, \`Row\`, \`Grid\`, \`SplitPane\` (supports \`resizable\` drag divider and narrow-sidebar wrap), \`DockTabs\` (tabbed single/split workspace with swap and resizable divider), \`Zoomable\`, \`ZoomControls\`, \`Spacer\`, \`Divider\`, \`H1\`–\`H3\`, \`Text\`, \`Code\`, \`Link\`.
- **Surfaces, Status & Feedback**: \`Card\`, \`CardHeader\`, \`CardBody\`, \`Callout\`, \`CollapsibleSection\`, \`DisclosureRow\` (native-style expandable row with \`status\` dot and \`headerAccessory\`), \`Modal\`, \`Drawer\`, \`RiskConfirmation\`, \`Toast\`, \`Tooltip\`, \`HoverCard\`, \`EmptyState\`, \`Pill\`, \`Tag\` (supports \`danger\` tone and \`onRemove\`), \`StateDot\`, \`ShortcutKeys\`, \`Stat\`, \`Swatch\`, \`ProgressBar\`, \`KeyValue\`, \`Timeline\`.
- **Controls, Files & Rich Data**: \`Button\`, \`IconButton\`, \`SegmentedControl\`, \`Input\`, \`TextInput\`, \`SearchInput\`, \`TextArea\`, \`Select\`, \`Checkbox\`, \`Toggle\`, \`Switch\`, \`InlineEditor\`, \`Tabs\`, \`Table\`, \`VirtualList\` + \`useVirtualList\`, \`Kanban\`, \`Markdown\`, \`DetailDocument\`, \`CodeBlock\`, \`JsonTree\` (collapsible tree with copy + one-click host \`inspectJson\`), \`FileTypeIcon\`, \`PathLabel\`, \`DocumentLink\` (renders file icon + path and opens DSH native Document Preview), \`ImagePreview\` (opens native \`ImageLightbox\`), \`DiffView\`, \`DiffStats\`, \`TodoList\`, \`TodoListCard\`, \`DAGView\`, \`Icon\`, plus helpers \`fileSizeText(bytes)\` and \`languageForPath(path)\`.
- **Charts**: \`BarChart\`, \`LineChart\`, \`PieChart\`, \`UsageBar\`.
- **Selection Rules**:
  - Use \`SegmentedControl\` (not pairs of manual buttons) for view/metric mode switches.
  - Use \`DocumentLink\` or \`PathLabel openOnClick\` whenever referencing workspace files so users can jump straight to DSH native Document Preview.
  - Use \`JsonTree\` (with \`inspectable\`) for JSON payloads/configs and \`DetailDocument\` for long Markdown specs or reports.
  - Use \`VirtualList\` whenever rendering 50+ log lines, events, or rows.
  - Wrap \`DAGView\` or large diagrams in \`Zoomable\` so users can zoom cleanly inside a narrow sidebar.
  - Use \`DisclosureRow\` with \`headerAccessory\` for expandable tool/check/audit records instead of nested cards.
- Offline utility classes are also available in \`className\` (\`flex\`, \`flex-col\`, \`grid\`, \`gap-2..6\`, \`p-2..6\`, \`rounded\`, \`rounded-lg\`, \`border\`, \`bg-surface\`, \`text-sm\`, \`text-muted\`, \`font-mono\`, \`w-full\`, \`items-center\`, \`justify-between\`, \`truncate\`).

## Inline Chat Card
After creating or updating a canvas, you may optionally surface a compact interactive card in your chat reply using a short \`canvas-card\` fence (collapsed by default so chats stay fast; set \`expanded: true\` for the primary artifact, or \`frameless: true\` to embed directly without card chrome and auto-size to content height):
\`\`\`canvas-card
path: .dsh/canvases/<slug>.canvas.tsx
title: Optional display title
summary: Optional one-line summary
frameless: true
\`\`\`
`

export function buildSystemPromptSection() {
  return [
    '## Canvas Mode',
    'Canvas mode is enabled for this session. Create or revise live interactive artifacts by editing `.dsh/canvases/<name>.canvas.{tsx,html,svg}` directly (preferring targeted `edit` on existing files) or via `canvas_write` when enabled; use `canvas_check` for dry-run diagnostics without writing to disk.',
    '- Workspace artifacts default to `.dsh/canvases/<name>.canvas.tsx` relative to the session working directory (supports `.canvas.tsx`, `.canvas.html`, `.canvas.svg` up to depth 4).',
    '- Read-only host metadata lives under `.dsh/canvases/.meta/`: look up `<key>` by relative canvas path in `.dsh/canvases/.meta/index.json`, then inspect `.dsh/canvases/.meta/<key>/diagnostics.json`, `.dsh/canvases/.meta/<key>/state.json` (or `canvas_state`), and `.dsh/canvases/.meta/<key>/revisions/`.',
    '- React canvases may import from `dsh/canvas`, `react`, and `lucide-react`, subscribe to live data via `useCanvasFile` / `useCanvasGlob` / `useHostData`, call native DSH overlays via `useCanvasHostBridge()` (`previewDocument`, `previewImage`, `inspectJson`, `showToast`, `confirm`), and use DSH-aligned SDK primitives (`SegmentedControl`, `JsonTree`, `DetailDocument`, `DocumentLink`, `DisclosureRow`, `HoverCard`, `VirtualList`, `DockTabs`, resizable `SplitPane`, `RiskConfirmation`).',
    '- Before creating or revising an artifact, load the `canvas` skill. Use real data unless the user asks for a mockup.',
  ].join('\n')
}
