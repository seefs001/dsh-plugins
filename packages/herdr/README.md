# dsh-herdr

Integrate [`herdr-core`](https://github.com/herdrdev/herdr-core) (`hc`) persistent terminals, OSC 7501 agent status trees, multi-machine SSH targets, and floating Peek overlays directly into DeepSeek Harness (DSH) Web.

## Features

- **Direct `herdr-core` framed socket bridge**: Connects to the local `herdr-core` Unix socket (`HC_SOCKET` / `config.toml` / `$XDG_RUNTIME_DIR` / `~/.local/state/herdr-core/<session>/<session>.sock`) using framed mode (`DATA`, `CREDIT`, `RESIZE`, `FOCUS`, `FACTS`, `AUTOMATIC_INPUT`, `SIZE_CONTROL`) and multiplexes streams over a single authenticated WebSocket at `/api/herdr/ws`.
- **Optional sidebar entries**: `sidebar.workspace.extra.rows` lists terminals and child agents under matching workspaces. `sidebar.sections` groups blocked, remote SSH, and unmatched terminals at the top. Stock DSH 0.3.0-rc.4 provides neither slot. Use the terminal switcher in the Herdr panel, right-sidebar tabs, or Peek instead.
- **Full-width terminal stage & right-sidebar docking**: Renders `@xterm/xterm` 6.0 (WebGL on fine-pointer desktop, DOM/Canvas on touch devices, with IME composition recovery and human-gesture vs `AUTOMATIC_INPUT` separation) in `main: herdr` (1-pane or 2-pane split) and in `sidebar.right.pane.tab` beside any DSH conversation.
- **Global Peek overlay & mobile ergonomics**: Shows a non-blocking bottom-right attention pill when background agents turn `blocked` or `done`, opens a floating Peek modal with quick `terminal.send` replies, and provides a mobile bottom dock (16px native input box, quick terminal keys, and one-tap selectable `terminal.read` plain-text mode).
- **Native terminal escape hatch**: One-click `Copy hc attach <addr>` to hand off heavy terminal editing to Ghostty / iTerm2 / WezTerm with `SIZE_CONTROL` negotiation.

## Install

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/herdr"
```

Requires `herdr-core` (`hc`) installed on the DSH Host machine.

## Configuration

Optional settings in your profile's `cordis.patch.yml`:

```yaml
- id: herdr
  name: dsh-herdr
  config:
    session: default
    socketPath: ""
    hcBin: ""
```
