# dsh-mobile-boost

Lightweight Web performance mitigation plugin for mobile and coarse-pointer browsers in DeepSeek Harness (DSH).

## What it mitigates

Active only under `@media (max-width: 768px), (pointer: coarse)` (desktop layouts are untouched):

- **Offscreen chat history skipping**: Applies `content-visibility: auto; contain-intrinsic-size: auto 96px` to older chat nodes while keeping the latest 4 nodes, hidden/folded nodes, and compaction markers untouched.
- **Per-row sidebar isolation & drawer compositing**: Applies `content-visibility: auto; contain-intrinsic-size: auto 32px` steadily to sidebar rows instead of toggling the whole list container on open/close, keeps the drawer column on an isolated `will-change: transform` + `contain: layout style paint` layer, and suppresses redundant sidebar width/scrollbar transitions on mobile.
- **Instant mobile drawer close on New Session**: When triggering New Session from an open mobile drawer, closes the drawer immediately via `layout.selectPanel(null)` before `uiWorkspace.startSession()` waits for the Host RPC, eliminating click-to-feedback delay and separating drawer exit from the conversation-to-hero DOM swap.
- **Host backdrop blur & corner-shape fallback**: Sets `--dsw-menu-backdrop-filter: none`, `--dsw-mask-blur: none`, `--dsw-corner-shape: round`, and an opaque `--dsw-specific-menu` fallback across light and dark themes on mobile.
- **Composer touch & paint reduction**: Sets `touch-action: manipulation` on composer and sidebar rows, replaces heavy composer card elevation shadows with a hairline border shadow, and disables flow `margin-top` transitions on mobile.

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/mobile-boost"
```
