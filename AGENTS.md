# dsh-plugins 项目协作规则

## 仓库定位与基线

- 本仓维护独立的 DeepSeek Harness（DSH）插件，位于 `packages/<name>`，包名固定为 `dsh-<name>`。
- 本机 DSH 安装基线为 `/Users/seefs/.bun/install/global/node_modules/@deepseek-ai/`（`engines.dsh`: `>=0.2.3-alpha.3 <0.3.0`）。
- 改动 `packages/acp-workbench` 时，先读 `packages/acp-workbench/AGENTS.md`（覆盖 ACP 协议、流式桥接、提问/审批交互与子进程/存储约束）。

## 规则与强制检查对照表

以下约束已固化到 `pnpm run check`（`scripts/oxlint-plugin.mjs` 与 `scripts/validate.mjs`）并在 CI 强制执行。若再出现同类重复错误，优先补齐自动化检查，再精简或更新本表。

| 规则 | 强制手段 |
| --- | --- |
| 禁注释（保留 shebang、文件头许可证、单行 URL、`// external: <reason>`）、禁 lint/TS 抑制注释、禁旧兼容标识 | `dsh/no-comments`、`dsh/no-suppression-comments`、`dsh/no-legacy-compat` |
| 禁用 DSH 0.2.3 已移除/禁用接口与错误用法（`ctx.locale.t`、`session.events`、`requestRejection`、`ctx.connection.admit`、`storageDomain.register`、`tools.setExecutor/selectExecutor/definitions/executable/schemas`、`tools.register(..., { when })`、`browserPeer`、Electron 不可用的 `window.prompt/confirm/alert`、客户端 `sessions.get()`、`[data-turn-tail].previousElementSibling` 抓取回复，以及测试 stub 虚构 `locale.t`） | `dsh/no-removed-host-apis` |
| `@deepseek-ai/dsh-client-ui-primitives` 仅允许使用 DSH 0.2.3 真实导出（含测试 stub 校验）；校验 `Menu`（`portal: true`）、`Tooltip`（`label` + `portal: true`）、`Toast`（`onDone`）、`MarkdownText`（`text`）、`Checkbox`（布尔 `onChange`）、`Modal`（`closeLabel` / `headless`）、`SettingsValueField`/`SettingsSecretField`（`text`/`onEdit`）、`SegmentedTabs`（`label`）契约；禁退回裸 `<select>` / `<details>` | `dsh/valid-ui-primitives`、`scripts/dsh-primitives-exports.mjs`、`test-utils/load-client.js` |
| 插件直接读取的 Cordis 服务 `ctx.<service>`（含嵌套子服务 `ctx.<parent>.<child>` 须同时声明父服务与子服务）及无保护调用 `useSessionStatus` 必须在 `inject` 中显式声明，可选服务改用 `ctx.get('<service>')` | `dsh/require-declared-inject`、`test-utils/load-client.js` |
| `uiConversation.events.register()` 的 `buildViewNode` 禁止对已物化节点返回 `null`（须查 `context.current?.get(target)` 并返回同 `key` 的 `visibility: 'hidden'`） | `dsh/no-withdraw-view-node` |
| 禁覆盖声明了子槽位的宿主槽位/条目（如 `sidebar.right.pane.tab` 内置页与容器槽位，改用子槽位或声明私有镜像子槽位）；委托 `base.component` 须合并 `base.inject?.()` 与按语言版本刷新的翻译函数，禁在缓存的 `inject` 中静态 `ctx.locale.bind()` | `dsh/safe-slot-shadowing` |
| 客户端 `Switch` 必须提供非空 `label`（或 `aria-label` / `aria-labelledby`） | `dsh/require-switch-label` |
| 服务端 `storageDomain.open()` 必须包裹在检查 `error?.code === 'already-open'` 的有界重试循环中 | `dsh/safe-storage-domain-open` |
| `commandUi.register()`（含封装命令对象）必填 `available` 回调，且 `icon` 必须传 `ComponentType`（禁传 `h(...)` ReactElement） | `dsh/require-command-available` |
| `useProjection('modelSelection')` 必须解包 `next ?? lastUsed`，禁止直读 `.provider` / `.model` / `.reasoningEffort` | `dsh/no-direct-model-selection-fields` |
| 读取宿主 `--dsw-alias-*` 必须通过 `document.body`，禁止直传 `document.documentElement` | `dsh/no-root-theme-computed-style` |
| 客户端内联 `en` / `zh` 词典键集合必须完全一致 | `dsh/locale-dict-parity` |
| 禁止整表订阅会话（`useSessions(s => s.byId\|s.ids)`、裸传 `ctx.sessions.list`） | `dsh/no-broad-session-subscription` |
| 非 HTTPS 页面兼容：客户端 `navigator.clipboard.writeText()` 须优先 DSH `writeClipboard` 或带 `execCommand('copy')` 降级；`crypto.randomUUID()` 须守卫函数存在性 | `dsh/safe-non-https-apis` |
| 文本输入（`input`/`textarea`/`Input`）的 `onKeyDown` 处理 `Enter` / `Escape` 必须守卫中文输入法组合态（`isComposing` / `keyCode === 229`） | `dsh/require-ime-guard` |
| 客户端 CSS 使用 `backdrop-filter` 必须附带移动端/粗指针降级（`backdrop-filter:none` + 不透明 `--dsw-alias-bg-*`） | `dsh/require-mobile-backdrop-fallback` |
| CSS 同规则同时使用 `min-width:0` 与 `white-space:nowrap` 必须声明 `overflow:hidden` | `dsh/no-unconstrained-nowrap` |
| 服务端 `setInterval` 必须 `.unref?.()` 且写响应流时守卫 `destroyed \|\| writableEnded`；客户端 `setInterval` 必须检查 `document.hidden` / `visibilityState` 或为有界自清理重试 | `dsh/safe-intervals` |
| 禁止在白名单外新增 `EventSource` 或任何 `document.body` `MutationObserver`（退役白名单项由校验自动报错清理） | `dsh/no-new-always-on-observers`、`scripts/validate.mjs` |
| 禁止在服务端 `async` 函数中调用同步 `fs.*Sync` | `dsh/no-server-hot-sync-fs` |
| 全部客户端产物（含 `message-actions`）必须与 `src/client*.js` 保持一致；禁 `dsh.client.immediately: true`、同仓零硬依赖、客户端包体体积预算、新 `client.js` 包必填 `test/client.test.js`、禁包内设计文档、目录与文档站全量同步 | `scripts/build-clients.mjs --check`、`scripts/validate.mjs` |

## 每次修改插件的性能护栏（必查）

每次新增或修改插件（无论功能、样式还是修复），除通过上述静态门禁外，必须主动核对以下 5 项：

1. **订阅最小化**：组件只订阅渲染所需的原始字段或带字段级相等比较的派生快照（`useSyncExternalStore` 缓存），确保工作区其他无关会话流式输出时不触发本组件重渲染。
2. **刷新频率与连接克制**：流式文本/思考/工具增量不得触发全量 snapshot 或全量 trace 拉取；DSH 本地跑在 HTTP/1.1（6 连接槽），默认走按需 `GET` + 写后回写 + `BroadcastChannel` + 窗口唤醒节流刷新；隐藏标签页暂停定时与网络刷新。
3. **移动端与首屏预算**：窄屏（`<=600px` 或 `@container (max-width:460px)`）下底栏/顶栏控件需折叠且不溢出；弹层在粗指针/窄屏关闭毛玻璃滤镜；重型依赖懒加载或池化复用单 iframe，不让 `client.js` 静默膨胀。
4. **Host 内存与存储边界**：`storageDomain` 与 `session_projcache` 启动全量载入内存且不淘汰，写入数据必须设条目数与单条字节上限并做**运行期定期裁剪**（不能只在启动时 prune）；超大临时态放按 session 隔离的内存结构（`WeakMap` 或有上限 LRU）；高频 flush 避免整树 `structuredClone`；所有定时器与监听器在卸载时清理。
5. **可感知性能改动必须量化**：涉及性能修复或热路径改造时，核对并报告真实指标（请求频次、重渲染次数、落盘字节、客户端包体 KiB），不凭代码猜测效果。

## UI 对齐与 DSH 0.2.3 运行时判断要点

- **主题层次与图标风格**：优先使用 1px `Icon*OutlineRegular` 与 `--dsw-*` 语义令牌并兼顾浅色模式；深色下 `--dsw-alias-bg-module-platform`（`bluish-800`）比 `--dsw-alias-card-fill`（`neutral-850`）更亮，分列/托盘背景应选更深层级或用 `--dsw-alias-bg-layer-2` 承托卡片以防图底反转。兼容 `0.2.3-alpha.2` 与 `alpha.3` 时注意 `InspectButton` 自 `0.2.3-alpha.3` 起导出。
- **会话内工具视图（`tool.call.toolview`）**：对齐原生 `ToolRow` / `DisclosureRow`（24px 单行披露、4px 展开缩进、双列 `IN`/`OUT` 卡片、分隔点加 `data-shimmer-decoration`、`Inspect` 默认隐藏且 hover/focus 显现并用 `--dsw-alias-border-l3` 边框），不做大块重边框卡片。
- **常用槽位与总线约定**：
  - `conversation.chat.assistant-actions` 接收 `{ sessionId, messageId }`，经 Host 调 `sessionQuery.readSession()` 读取真实消息；按钮做 `28×28` 图标按钮配 `Tooltip`，由宿主 `[data-actions-reveal]` 控制显隐。
  - `sidebar.panellist.trailing` 在侧栏收起态宿主已声明 `position: absolute`，角标不要叠第二层绝对定位。
  - 面向用户的插件配置应接入原生 `settings.section` + `settings.section.icon`；跨插件共享总线（如 `window.__DSH_HASH_MENU__`）须自带兜底宿主（`registerHost` + `isActiveHost`），保证单装可用且零硬依赖。
- **0.2.3 宿主契约细节**：
  - 服务端只读接口禁止调用 `sessionController.resolveAgent()`（会把冷会话唤醒进内存），冷会话记录改走 `sessionQuery.readSession()`。
  - 程序化创建归属指定目录的会话时，先经 `workspaceController.create({ path })` 拿 `workspaceId` 再传 `sessionController.create()`；`worktrees.create(agent, { name })` 会原地切换调用会话的 `cwd` 并记录归属，禁止建临时 helper 会话后立刻归档（会触发 `WorktreeReclamation` 删除新建工作树）。
  - 会话流客户端插件需核对 `facets` 声明；会话日志只追加，`surfaceOp: 'replace'` 不会自动隐藏旧界面节点也不会触发续写；`ctx.theme` 通过 `getTheme()` 读快照（`active.colorScheme`）并监听 `theme/change`；`ctx.layout` 切主面板用 `selectPanel(id)`。注册到 `sidebar.panellist` 等启动期槽位的 `label: () => ...` 会在 `@deepseek-ai/dsh-client-ui-sidebar` 激活执行 `syncPanels()` 时同步求值，抛错会导致整个 Web 启动失败。写 `client.js` 前务必查实对应 `@deepseek-ai/dsh-client-*` 源码。
  - 客户端静态样式通过 `window.__ModuleLoader__.load({ id, [chunk,] factory, meta: () => ({ stylesheets: { '<path>': { text: () => CSS } } }) })` 声明，交由 `DocumentStyles` 按依赖拓扑挂载在 `@deepseek-ai/dsh-client-ui-primitives` 之后；同一包内的 `client.js` 与懒加载 chunk（如 `client.page.js` / `client.board.js`）须使用不同路径键（如 `'client.css'` vs `'client.page.css'`），不得在 `apply(ctx)` 里 `document.head.append(style)` 抢先插入导致原语单类规则反覆写；覆盖 `Button` 的 `:disabled`/`:hover:not(:disabled)` 或 `CodeBlock` 的 `:not(:last-child)` 等高特异性原语规则时仍须保持对应优先级。
- **键盘与移动端细节**：全局快捷键排除 `BUTTON` / `A` / 菜单与打开中的 `Modal`；悬停样式包裹在 `@media (hover: hover)` 内；移动端粗指针可编辑输入保持 `>= 16px` 字号避免 iOS Safari 聚焦放大。
- **查源码与本机联调**：优先使用 `cordis_inspect`，其次直读 `/Users/seefs/.bun/install/global/node_modules/@deepseek-ai/` 对应包（部分包无 `src/`，先看包顶层目录）。本机 `web` profile 通过 `link:` 软链直连本仓并禁用 `hmr`/`client-hmr`：`ClientModuleRegistry` 在启动或插件条目重启时将 `lib/client*.js` 一次读入内存并按 `(mtimeMs, ctimeMs, size)` 哈希以 `immutable` 提供服务，禁用 `client-hmr` 时不会调用 `rebuilt()`；因此改 `cordis.patch.yml`、`package.json`、服务端 `lib/*.js` 或重建浏览器端 `lib/client*.js`（`pnpm run build:clients`）后，都必须重启 `dsh --profile web`（或在插件管理中重开关对应插件触发条目重启）再刷新页面生效。

## 构建与验证（cwd: `/Users/seefs/work/dsh-plugins`）

Host 端（`lib/*.js`）为纯 ESM，无需构建。浏览器端源码位于 `packages/<name>/src/client*.js`，改动后统一运行 `pnpm run build:clients`（`scripts/build-clients.mjs` 使用 `esbuild` 确定性压缩至 `lib/client*.js`、`pi-tools/client.js` 并自动触发 `message-actions` 构建；CI 与 `pnpm run check` 通过 `pnpm run build:clients:check` 强制校验一致性）。此外以下 3 个包在改动运行时/渲染器源码后需运行专用构建：

- `canvas`：`pnpm --filter dsh-canvas build`
- `diagram-preview`：`pnpm --filter dsh-diagram-preview build`
- `pi-tools`（改 `runner/` 或 Pi 依赖时）：`pnpm --filter dsh-pi-tools build:runner:all`

常规验证（新增或大改含 `client.js` 的插件时补齐 `test/client.test.js`，按真实 DSH 运行时接口构造最小 stub 覆盖 `plugin.apply(ctx)`、槽位 `label()` 求值与组件首屏渲染）：

```bash
pnpm run build:clients                   # 从 src/client*.js 构建压缩后的客户端产物
pnpm run check                           # build:clients:check + oxlint + scripts/validate.mjs + node --test
node --test packages/<name>/test/*.test.js
pnpm run docs:typecheck                  # 改动 apps/docs 时运行
```

## 新增或移除插件的同步清单

改动 `packages/*` 目录成员时，必须同步更新（`scripts/validate.mjs` 强校验）：

1. `README.md` 与 `README.zh.md`
2. `apps/docs/lib/plugins.ts`
3. `apps/docs/content/docs/plugins/<slug>.mdx` 与 `apps/docs/content/docs/plugins/meta.json`
4. 包内 `locale/{en,zh}.json`（`meta.title`、`meta.description` 键完全一致）、`icon.svg`、`README.md`、`cordis.patch.yml`
