# DSH 插件开发

## 宿主边界

- 先用 `cordis_inspect` 核对契约。写客户端前查本机已安装的 `@deepseek-ai/dsh-client-*` 源码，不按测试 stub 猜接口。新增或大改客户端时，验证 `apply(ctx)`、槽位标签求值和首屏渲染。启动期 `sidebar.panellist` 标签会同步求值，异常可阻断整个 Web 启动。
- 只读接口用 `sessionQuery.readSession()`。`sessionController.resolveAgent()` 会唤醒冷会话。按目录创建会话时，把 `workspaceController.create({ path })` 返回的 `workspaceId` 交给 `sessionController.create()`。工作树由实际使用它的会话创建；创建会切换该会话的 `cwd`，归档临时创建者可能回收工作树。
- 处理会话流时核对 `facets`。日志只追加，`surfaceOp: 'replace'` 不会隐藏旧节点，也不会触发续写。主题从 `getTheme().active.colorScheme` 读取并监听 `theme/change`；切主面板用 `ctx.layout.selectPanel(id)`。
- 跨插件共享总线要在只安装任一参与插件时仍可用。设置接入 `settings.section` 和 `settings.section.icon`。
- 插件注册到 `ctx.tools` 的工具在原生 `pi` 预设走 `globalExposure: codemode`，在 ACP 会话由 `acp-workbench` 自动挂进 `dsh_mcp`（`server: "dsh_tools"`）；两边都在运行时自动从各工具 `description` 提取首句生成发现目录。新增或修改工具时，把触发场景和核心能力写在 `description` 首句；仅高频全局工具才加入 `packages/pi-tools/cordis.patch.yml` 的 `globalTools`。

## 性能

每次改插件，按涉及的路径核对：

- 组件只订阅渲染所需字段。无关会话流式输出不应触发重渲染；派生快照按字段比较并复用。
- 增量事件不拉取全量 snapshot 或 trace。本地 HTTP/1.1 连接有限，优先按需 GET、写后更新本地状态、跨窗口广播和唤醒时节流刷新。标签页隐藏时暂停定时和网络刷新。
- `storageDomain` 和 `session_projcache` 会全量驻留内存。限制条目数和单条字节数，运行中定期裁剪。大临时状态按会话隔离，用 `WeakMap` 或有上限的 LRU。高频写入不要复制整树；卸载时释放监听器和定时器。
- 重型依赖延迟加载，或池化复用单个 iframe。改热路径时报告受影响的实测指标，如请求次数、重渲染次数、落盘字节或客户端 KiB。

## 界面

- 宿主原生 UI 原语白名单（`@deepseek-ai/dsh-client-ui-primitives`，完整导出表见 `scripts/dsh-primitives-exports.mjs`，由 `dsh/valid-ui-primitives` 静态校验）：
  - 交互控件：`Button`、`Input`、`Checkbox`（`onChange(checked)` 接收布尔值）、`Switch`（必传 `label`）、`SegmentedControl`、`SegmentedTabs`（必传 `label`）、`InlineEditor`。
  - 弹层与反馈：`Tooltip`（用 `label` 且必传 `portal: true`）、`Modal`（非 `headless` 必传 `closeLabel`）、`Menu` / `MenuSurface` / `MenuGroup` / `MenuItemButton`（必传 `portal: true`；替代 `<select>` 与自绘 Popover/Dropdown，宿主无 `Popover`/`Dropdown` 导出）、`HoverCard`、`Toast`（必传 `onDone`）、`RiskConfirmation`、`ImageLightbox`。
  - 内容与工具行：`DisclosureRow`（替代 `<details>`；工具行样式对齐宿主 `ToolRow` 约定）、`InspectButton`、`Pill`、`Tag`、`StateDot`、`MarkdownText`（必传 `text` 与 `labels`）、`CodeBlock`、`DiffBlock`、`TerminalBlock`、`ReadBlock`、`JsonTree`。
  - 图标与令牌：优先 1px `Icon*OutlineRegular`、颜色与圆角统一用 `--dsw-*` 令牌、剪贴板优先 `writeClipboard`。
- 工具行对齐宿主 `ToolRow` / `DisclosureRow`：24px 单行、展开缩进 4px、双列 IN/OUT，分隔点用 `data-shimmer-decoration`。Inspect 在 hover 或 focus 时显示，边框用 `--dsw-alias-border-l3`。
- `conversation.chat.assistant-actions` 用 `{ sessionId, messageId }` 从 Host 读取真实消息。按钮用 28×28 图标和 Tooltip，由宿主 `[data-actions-reveal]` 控制显隐。侧栏收起时 `sidebar.panellist.trailing` 已绝对定位，不在角标叠加绝对定位。
- 图标优先用 1px `Icon*OutlineRegular`，颜色用 `--dsw-*` 令牌并核对浅色模式。深色托盘需比卡片深；`--dsw-alias-bg-module-platform` 比 `--dsw-alias-card-fill` 亮。
- 静态 CSS 注册在模块的 `meta().stylesheets`，让 `DocumentStyles` 排序，不在 `apply` 中向 `document.head` 插入样式。入口和懒加载块使用不同的样式路径键；覆盖 `Button`、`CodeBlock` 的状态或伪类时核对选择器优先级。
- 视口不超过 600px 或容器不超过 460px 时折叠顶栏、底栏控件。关闭毛玻璃后，窄屏和粗指针下的弹层要用不透明的 `--dsw-alias-bg-*` 背景。粗指针输入字号至少 16px，悬停样式限 `@media (hover: hover)`。全局快捷键避开按钮、链接、菜单与已打开的 Modal。
- 每次修改 `packages/<name>/src/client*.js` 后，运行 `node scripts/verify-changed.mjs --pkg <name>` 重建产物、检查 `< 64 KiB` 体积预算、跑 Oxlint/单测，并在 Node 烟雾环境中校验 `apply(ctx)`、原语导出与槽位标签求值。
