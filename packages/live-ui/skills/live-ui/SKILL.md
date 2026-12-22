---
name: live-ui
description: Render streaming interactive inline UI (sliders, steppers, calculators, interactive SVG diagrams, sortable tables, live diffs) inside a DSH chat answer via a ```live-ui fence when visual interaction explains an answer better than plain text.
---

# Live UI

Emit a fenced ```` ```live-ui ```` block (top-level JS + one trailing root JSX expression) to render interactive UI inline in chat.

## Judgment

- **Default to Markdown** for direct answers, prose, code edits, commands, or short static tables.
- **Use `live-ui`** when interactive tuning, step-by-step playback, live diff/comparison, sortable/filterable tables, or reactive SVG visuals explain the answer materially better than text.
- **Escalate:** use **Foldwork (`dsh-artifacts`)** for durable, shareable, multi-file, or full HTML/Canvas/3D/WebAudio apps; build a **DSH plugin** for permanent workspace panels.

## Authoring rules

1. Put all `useState(...)` calls at the top so early controls mount and stay usable while trailing JSX streams in.
2. Write plain top-level JS + JSX only. No `import`/`export`, no network calls, no DOM/`window` APIs.
3. Keep render logic fast and bounded (null-origin sandbox enforces loop and timeout limits).
4. Call `actions` only inside event handlers (`onClick`, `onChange`), never during render.

## Primitives

- **Layout:** `Stack(direction, gap, align, justify, wrap)`, `Row(gap, align, justify, wrap)`, `Grid(cols, minWidth, gap)`, `Card(title, subtitle, tone, footer, compact)`, `Section(title, description, collapsible, defaultOpen)`, `Divider(label)`
- **Content:** `Heading(level)`, `Text(variant, tone, align)`, `Md(content|children)`, `Badge(tone, label|children)`, `Metric(label, value, unit, delta, tone, hint)`, `Callout(title, tone)`, `Progress(value, max, label, showValue, tone)`, `KV(items:[{label,value,tone?}] | label+value)`
- **Data:** `Table(columns:[{key,label,align?,sortable?}]|string[], rows, compact, searchable)`, `Code(language, code|children, title)`, `Diff(before, after, mode:'inline'|'split', title)`
- **Controls:** `Slider(label, value, min, max, step, unit, onChange)`, `Button(variant:'primary'|'outline'|'ghost'|'danger', size, disabled, active, onClick)`, `Toggle(label, checked, description, disabled, onChange)`, `Checkbox(label, checked, description, disabled, onChange)`, `Segmented(options, value, label, onChange)`, `Tabs(items:[{value,label,content?}], value, defaultValue, onChange)`, `Select(label, options, value, placeholder, disabled, onChange)`, `Input(label, value, placeholder, type, min, max, step, onChange)`
- **Flows & visuals:** `Stepper(steps:string[]|{title,description?}[], current, showControls, onChange)`, `Checklist(items:[{id,label,checked?,note?}], onToggle)`, `BarChart(data:[{label,value,color?,note?}], height, unit, selected, onSelect)`, `LineChart(data:[{label,value,note?}]|number[], height, unit, color, selected, showPoints, onSelect)`, `Svg(viewBox, width, height)`
- **Host bridges:** `FileRef(path, line, column, label)`, `PromptButton(label, prompt, variant)`, `CopyButton(label, text, variant)`

**Actions (handlers only):** `actions.copy(text)`, `actions.openFile(path, line)` (copies path if right sidebar unavailable), `actions.fillPrompt(text)` (draft only, never auto-submits).

## Examples

```live-ui
const [hit, setHit] = useState(85)
const [db, setDb] = useState(40)
const avg = ((hit / 100) * 2 + (1 - hit / 100) * db).toFixed(1)
const w = Math.min(220, Math.round((Number(avg) / 60) * 220))

<Card title="Cache Latency">
  <Stack gap={10}>
    <Slider label="Hit rate" value={hit} min={0} max={100} step={1} unit="%" onChange={setHit} />
    <Slider label="DB latency" value={db} min={5} max={120} step={5} unit="ms" onChange={setDb} />
    <Grid cols={2} gap={8}>
      <Metric label="Expected p50" value={avg} unit="ms" tone={Number(avg) < 12 ? 'success' : 'warning'} />
      <Metric label="Miss penalty" value={db - 2} unit="ms" />
    </Grid>
    <Svg viewBox="0 0 220 20" width="100%" height="20">
      <rect x="0" y="4" width="220" height="12" rx="4" fill="currentColor" opacity="0.12" />
      <rect x="0" y="4" width={w} height="12" rx="4" fill="#5285ad" />
    </Svg>
  </Stack>
</Card>
```

```live-ui
const [step, setStep] = useState(0)
const steps = [
  { title: 'Add index', description: 'Build concurrently without locking writes.' },
  { title: 'Swap query', description: 'Filter on the indexed user_id column.' },
  { title: 'Verify plan', description: 'Confirm Index Scan in production.' },
]

<Card title="Zero-downtime Index Rollout">
  <Stack gap={10}>
    <Stepper steps={steps} current={step} onChange={setStep} />
    {step === 0 && <Code language="sql">{'CREATE INDEX CONCURRENTLY idx_uid ON orders(user_id);'}</Code>}
    {step === 1 && <Diff before={'WHERE lower(email) = $1'} after={'WHERE user_id = $1'} mode="inline" />}
    {step === 2 && <PromptButton label="Draft EXPLAIN" prompt="Run EXPLAIN ANALYZE on orders query." />}
  </Stack>
</Card>
```
