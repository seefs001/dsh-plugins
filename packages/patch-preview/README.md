# dsh-patch-preview

Structured multi-file diff viewer for DeepSeek Harness (DSH). Overrides the native right-sidebar preview for `.patch` and `.diff` files via `ctx.documentPreviews` (`priority: 'extension'`), and exposes a zero-coupling lazy-loaded `PatchViewer` bridge for sibling plugins such as `dsh-task-board` and `dsh-github-panel`.

## Features

- **Right-sidebar `.patch` / `.diff` override**: Opens any patch or unified diff in the native document preview tab with structured multi-file rendering while preserving the host viewer switcher (plain text remains available as fallback) and wrap toggle.
- **Unified & Split modes**: Switch between unified diff lines and synchronized side-by-side split columns with syntax highlighting via `@deepseek-ai/dsh-client-ui-primitives` (`useCodeHighlighter` + `languageForPath`).
- **Comfortable navigation in narrow panes**: Sticky summary toolbar (`K files · +N -M`), collapsible file jump list, file path filter (shown when 3 or more files are present), collapse/expand all, per-file status badges (`A`/`M`/`D`/`R`/`C`/`BIN`), and one-click copy for raw patch or file path.
- **Large patch protection**: Automatically collapses huge files or files beyond the initial display count and progressively renders long hunks (`+400 lines` / `Show all`) so multi-thousand-line patches stay responsive.
- **Format-patch & non-git diff support**: Captures `git format-patch` commit preambles cleanly, handles renames, binary files, mode-only changes, raw `diff -u` output, and raw-text fallback when no hunks exist.

## Cross-Plugin Client Bridge

When enabled, `dsh-patch-preview` attaches a read-only bridge at `window.__DSH_PATCH_PREVIEW__`:

- `version`: `1`
- `previewId`: `'dsh-patch-preview'`
- `isReady()`: returns whether the lazy `client.viewer.js` chunk is already loaded
- `loadViewer()`: returns `Promise<{ PatchViewer, parseUnifiedDiff, summarizePatch, buildSplitRows }>`
- `subscribe(listener)`: subscribes to lazy chunk load state changes and returns an unsubscribe function
- `PatchViewer`: ready-to-render React component proxy that lazily loads `client.viewer.js` on demand
- `parseUnifiedDiff(text)`: parses unified diff text into structured files and hunks
- `summarizePatch(text)`: synchronously returns `{ fileCount, additions, deletions, binaryCount, files }` without loading the viewer chunk

## Install

```bash
dsh plugin install dsh-patch-preview
```
