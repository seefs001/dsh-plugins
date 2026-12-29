# DSH 插件开发

新建、修改或升级插件时，先按[原版与 fork 兼容](../AGENTS.md#原版与-fork-兼容)核对宿主依赖、降级路径和验证范围。

## 规则与强制手段

以下约束由 CI 与本地 `pnpm run check` 自动拦截；新增同类失误时优先在更高层级补齐校验并更新本表，若架构上已不可能发生则移除该行。

| 规则 | 强制手段 |
| --- | --- |
| 禁注释（保留 shebang、文件头许可证、单行 URL、`// external: <reason>`）、禁 lint/TS 抑制注释、禁旧兼容标识、禁未声明变量引用、禁未判空 `Number.isFinite(Number(nullable))` | `no-undef`、`dsh/no-comments`、`dsh/no-suppression-comments`、`dsh/no-legacy-compat`、`dsh/no-nullable-number-coercion` |
| 禁用 DSH 0.2.3–0.4.0-alpha.2 已移除/误用宿主接口（`ctx.locale.t`、`session.events`、`requestRejection`、`ctx.connection.admit`、`storageDomain.register`、`tools.*` 旧接口、`browserPeer`、`window.prompt/confirm/alert`、客户端 `sessions.get()`、`[data-turn-tail].previousElementSibling`、服务端 `sessionController.selectModel()`、`agentCarrier`、`parentAgentOptionsForDelegation`、`agent/request-error`、`.on()/.once()` 布尔第三参、`ctx.timer`、`ctx.agentLoop.create()`、`ctx.remote.session.search()`、`data-conversation-composer-overlay`） | `dsh/no-removed-host-apis` |
| 宿主事件参数签名：`session/created` 与 `session/disposed` 接收 `(session)`、`session/event` 接收 `(session, event)`，禁止解构 `({ session })`；`agent/*` 事件接收单对象载荷 `({ agent, ... })` | `dsh/valid-host-event-handlers` |
| 服务端查询 `ctx.skills`（`list`/`snapshot`/`get`）须传 `scope`（活跃 Agent 或 `agentPresets.acquireScope()` 租约并在 `finally` 释放），读取调用策略须经 `skill.invocation.userInvocable` / `modelInvocable` | `dsh/valid-skills-query` |
| 插件直读的 Cordis 服务（含 `uiSession:sessionStatus`、`remote:*` 等冒号键关联服务；`uiSession.sessionStatus` 旧点号键由 `dsh/no-legacy-compat` 禁用）及无保护调用 `useSessionStatus` 须声明在 `inject` 中，可选服务用 `ctx.get()`；服务端读取工作区主目录统一走 `workspaceRegistry.environments.mainDirectory(ws.defaultEnvironmentId)`（DSH 0.4 已移除服务端 `Workspace.path`） | `dsh/require-declared-inject`、`dsh/no-legacy-compat`、`scripts/dsh-contract.mjs`、`test-utils/load-client.js` |
| `uiConversation.events.register()` 的 `buildViewNode` 禁对已物化节点返回 `null`（须返回 `visibility: 'hidden'`） | `dsh/no-withdraw-view-node` |
| 禁覆盖声明子槽位的宿主槽位/条目；委托 `base.component` 须合并顶层 `base.inject?.()` 并按语言版本刷新顶层 `base.locale` 翻译（禁跳过顶层直读 `base.options.locale`/`base.options.inject`）；禁在 `slots.register({ inject })` 中静态 `ctx.locale.bind()` | `dsh/safe-slot-shadowing` |
| 跨插件不得在同槽位同 `key` 使用相同 `priority`（如 `tool.call.toolview` 的 `write`/`edit`/`grep` 分层）或重复 `id`；成对槽位（`settings.section` <-> `settings.section.icon`、`sidebar.panellist.trailing` -> `sidebar.panellist`）须同 `id` 配对且设置分区必填 `label` | `scripts/validate.mjs`（全仓 43 插件运行时烟雾校验） |
| `commandUi.register()` 必填 `available` 回调且 `icon` 传 `ComponentType`（禁传 `h(...)`） | `dsh/require-command-available`、`scripts/dsh-contract.mjs` |
| `useProjection('modelSelection')` 须先解包 `next ?? lastUsed`；读取 `--dsw-alias-*` 须经 `document.body`；`userText.register().match()` 须未命中返 `undefined` 且命中返扁平 `{ id, start, end, data }`；读当前语言须经 `locale.getSnapshot().active`；读右栏参数须经 `useTabInfo().tab.navigation.params`；`useSyncExternalStore` 禁内联返回新对象/数组快照 | `dsh/no-direct-model-selection-fields`、`dsh/no-root-theme-computed-style`、`dsh/valid-client-host-contracts`、`dsh/no-inline-store-snapshot` |
| `@deepseek-ai/dsh-client-ui-primitives` 仅限真实导出（含测试 stub），校验 `Menu`/`Tooltip`/`Toast`/`MarkdownText`/`ImageLightbox`（必填 `labels`、禁 `open`）/`HoverCard`（必填 `anchor`/`content`、`side` 仅限 `end`/`start`、`surface` 仅限 `dark`/`theme`、禁 `children`/叠原生 `title`）/`Checkbox`/`Modal`（含禁内嵌 `autoFocus`）/`Input`（用 `icon`）/`Switch`/`Settings*Field`/`SegmentedTabs` 契约，禁裸 `<select>` / `<details>` / `<dialog>` / `.showModal()` | `dsh/valid-ui-primitives`、`dsh/require-switch-label`、`dsh/no-native-dialog`、`scripts/dsh-primitives-exports.mjs`、`scripts/dsh-contract.mjs` |
| Modal 样式不覆写桌面 24px 底部内边距（DSH 0.4.0-alpha.2 `Modal` 原生自带底部安全区，自定义遮罩布局用 `rootClassName`，禁止 `[role="presentation"]:has(...)`），宽高上限用 `min(Xpx, 100%)` 与 `max-height: 100%` 而非 `calc(100vw/100dvh - ...)`；侧栏 `[data-row-part="icon"]` 固定 16×16 禁塞入多字符文本 | `dsh/safe-modal-css`、`dsh/safe-sidebar-row-icon` |
| 静态 CSS 注册在 `meta().stylesheets`（入口与懒加载分包用不同样式键），白名单外禁在客户端 `document.createElement('style')` | `dsh/no-imperative-style-tag`、`scripts/validate.mjs`、`scripts/dsh-contract.mjs` |
| 客户端三层持久化：跨设备且需 Agent 读写的数据走 DSH-FS / `storageDomain`；跨设备纯 UI 偏好走 `globalThis.__DSH_CLIENT_PREFS_API__ ?? localStorage`；单标签页瞬态草稿走 `sessionStorage`，白名单外禁裸读写 `localStorage` | `dsh/no-raw-localstorage`、`scripts/validate.mjs` |
| 主题令牌仅限宿主已定义 `--dsw-*`（禁非兜底裸用暗色倒挂令牌 `--dsw-alias-bg-module-platform`；危险/红底控件须配 `--dsw-alias-label-on-color` 并覆写 `--dsw-alias-label-primary-foreground`，禁在暗色倒挂黑字；Button 主色覆写直引宿主 `--dsw-*` 禁引页内作用域变量；禁 CSS 自定义属性自循环引用）；`:hover` 须包在 `@media (hover: hover)`；悬停显隐控件 `opacity:0` 禁缺触屏兜底；禁裸 `100vh`；`:focus-visible` 去 `outline` 须提供可见替代环；`backdrop-filter` 须配移动端降级；`min-width:0` + `nowrap` 须配 `overflow:hidden` | `dsh/valid-dsw-tokens`、`dsh/require-hover-media-guard`、`dsh/no-hover-only-hidden`、`dsh/no-100vh-mobile`、`dsh/no-focus-outline-none`、`dsh/require-mobile-backdrop-fallback`、`dsh/no-unconstrained-nowrap`、`pnpm run audit:ui-collab` |
| 客户端内联 `en`/`zh` 词典键集合一致；文本输入 `Enter`/`Escape` 须守卫 IME 组合态；非 HTTPS 兼容 `writeClipboard` / `crypto.randomUUID` | `dsh/locale-dict-parity`、`dsh/require-ime-guard`、`dsh/safe-non-https-apis` |
| 服务端 `storageDomain.open()` 须含 `already-open` 有界重试；`setInterval` 服务端须 `.unref?.()` 且写流前判关闭、客户端须判 `document.hidden`；`async` 服务端禁同步 `fs.*Sync`；禁整表订阅会话与白名单外常驻 `EventSource` / `document.body` 观察器 | `dsh/safe-storage-domain-open`、`dsh/safe-intervals`、`dsh/no-server-hot-sync-fs`、`dsh/no-broad-session-subscription`、`dsh/no-new-always-on-observers` |
| 各包独立内嵌的 `packages/*/lib/dsh-fs.js` 共享函数、`packages/*/lib/session-lifecycle.js`（`session-lifecycle.v1` 单例总线）、跨插件共享总线（自动发现全部 `panel-nav` 参与包并禁跨面板无参 `selectPanel()`、`getDshFsEventsBus`、`hashMenuBus`/`detectHash`、`pi-ai-hook`）及包内跨端镜像模板逻辑须逐字节语义一致；全部 `Symbol.for(...)` 跨包总线须在 `CROSS_PLUGIN_BUSES` 登记生产方、消费方与降级语义；拦截散装 `turn/end` 状态追踪与在 `ctx.inject` 内注册单例 `*Owner` 锁释放 | `scripts/validate.mjs`、`scripts/dsh-contract.mjs` |
| 客户端组件与自定义 Hook 遵守 React Hooks 调用顺序（禁条件、早返回后或非 Hook 函数内调用 Hook）；多 chunk 插件在无 `require.syncChunk` 环境下首帧与异步分包就绪后二次渲染不得抛出 Hook 顺序错或未定义引用 | `react-hooks/rules-of-hooks`（`.oxlintrc.json`）、`scripts/dsh-contract.mjs`（`smokeCheckClientAsyncChunks`）、`scripts/validate.mjs` |
| 客户端产物与源码一致、单包入口与总包客户端体积预算（`CLIENT_SIZE_BUDGETS` / `CLIENT_TOTAL_SIZE_BUDGETS`）、源码行数上限（新文件 <= 1,500 行、存量巨文件 `SOURCE_LINE_BUDGETS` 只缩不扩）、全仓 `apply(ctx)`/槽位标签/懒分包烟雾检查、零跨包硬依赖、禁 `immediately: true`、白名单自动收紧、文档目录与插件计数同步；TLA+ 形式化规格漂移巡检 | `scripts/build-clients.mjs --check`、`scripts/validate.mjs`、`scripts/dsh-contract.mjs`、`scripts/check-formal-drift.mjs` |

## 宿主边界（人工判断要点）

- 先用 `cordis_inspect` 核对契约；写客户端前查本机已安装的 `@deepseek-ai/dsh-client-*` 源码，不按测试 stub 猜接口。启动期 `sidebar.panellist` 标签会同步求值，异常可阻断整个 Web 启动。
- 只读接口用 `sessionQuery.readSession()`；`sessionController.resolveAgent()` 会唤醒冷会话。按目录创建会话时，把 `workspaceController.create({ path })` 返回的 `workspaceId` 交给 `sessionController.create()`。工作树由实际使用它的会话创建；创建会切换该会话的 `cwd`，归档临时创建者可能回收工作树。
- 处理会话流时核对 `facets`。日志只追加，`surfaceOp: 'replace'` 不会隐藏旧节点，也不会触发续写。主题从 `getTheme().active.colorScheme` 读取并监听 `theme/change`；切主面板用 `ctx.layout.selectPanel(id)`。
- 跨插件共享总线要在只安装任一参与插件时仍可用，新增或修改 `Symbol.for(...)` 键须在 `scripts/dsh-contract.mjs` 的 `CROSS_PLUGIN_BUSES` 登记生产方、消费方与缺失降级行为。跳转到[作品](artifacts/README.md)时，向 `getPanelNavBus().navigate('artifacts', { artifactId, sessionId })` 传裸 ID，由接收方切换面板，未处理时展示降级操作。
- 客户端持久化遵守三层边界：跨设备且需 Agent 读写的数据走 DSH-FS / `storageDomain`；跨设备纯 UI 偏好走宿主 `globalThis.__DSH_CLIENT_PREFS_API__`（仅在原版缺失时经 `?? localStorage` 回退）；本机单标签页草稿或瞬态布局走 `sessionStorage`（禁止往 `localStorage` 存业务主数据）。
- 全局总线抢占单例 `*Owner` 锁时，立即在 `ctx.effect` 注册释放回调，确保插件在 `ctx.inject` 服务就绪前卸载也会释放锁。
- 异步连接、配置、缓存写回与权限对账（如 `connect`/`configure`、`reconcileSession`、`TtlCache`、socket 引导）在 `await` 后修改共享状态或落盘前，复核当前代次（`isCurrent`/`epoch`/`generation`/`connToken`）与存活态，拆连或清空时立即递增代次。
- DSH-FS `commitWrite` 在串行锁内复核 `validateWrite` 捕获的 `baseRev` 再落盘；watcher 校验前先比对归一化宿主序列化文本，冲突回写放入同一串行队列；跨重连去重表（如 `pendingCreates`/`pendingMessages`）挂在连接器而非单次连接实例上。
- 运行时跟踪器的审批/提问 `attention` 只作快照优先级覆盖层，保留并暂存期间到达的 `turn/end`、`agent/error` 与子代理完成回调，并在 `agent/disposed` 及 `next()` 同步抛错时清理。
- 插件注册到 `ctx.tools` 的工具在原生 `pi` 预设走 `globalExposure: codemode`，在 ACP 会话由 `acp-workbench` 自动挂进 `dsh_mcp`（`server: "dsh_tools"`）；两边都在运行时自动从各工具 `description` 首句生成发现目录。新增或修改工具时，把触发场景和核心能力写在 `description` 首句；仅高频全局工具才加入 `packages/pi-tools/cordis.patch.yml` 的 `globalTools`。

## 性能（人工判断要点）

- 组件只订阅渲染所需字段。无关会话流式输出不应触发重渲染；派生快照按字段比较并复用。
- 增量事件不拉取全量 snapshot 或 trace。本地 HTTP/1.1 连接有限，优先按需 GET、写后更新本地状态、跨窗口广播和唤醒时节流刷新。标签页隐藏时暂停定时和网络刷新。
- `storageDomain` 和 `session_projcache` 会全量驻留内存。限制条目数和单条字节数，运行中定期裁剪。大临时状态按会话隔离，用 `WeakMap` 或有上限的 LRU。高频写入不要复制整树；卸载时释放监听器和定时器。
- 重型依赖延迟加载，或池化复用单个 iframe。改热路径时报告受影响的实测指标，如请求次数、重渲染次数、落盘字节或客户端 KiB。

## 界面（人工判断要点）

- 工具行对齐宿主 `ToolRow` / `DisclosureRow`：24px 单行、展开缩进 4px、双列 IN/OUT，分隔点用 `data-shimmer-decoration`。Inspect 在 hover 或 focus 时显示，边框用 `--dsw-alias-border-l3`。
- `conversation.chat.assistant-actions` 用 `{ sessionId, messageId }` 从 Host 读取真实消息。按钮用 28×28 图标和 Tooltip，由宿主 `[data-actions-reveal]` 控制显隐。侧栏收起时 `sidebar.panellist.trailing` 已绝对定位，不在角标叠加绝对定位。
- 图标优先用 1px `Icon*OutlineRegular`，核对浅色模式对比度。深色托盘需比卡片深；`--dsw-alias-bg-module-platform` 比 `--dsw-alias-card-fill` 亮。覆盖 `Button`、`CodeBlock` 的状态或伪类时核对选择器优先级。
- 视口不超过 600px 或容器不超过 460px 时折叠顶栏、底栏控件。粗指针输入字号至少 16px。全局快捷键避开按钮、链接、菜单与已打开的 Modal。
- 每次修改 `packages/<name>/src/client*.js` 后，运行 `node scripts/verify-changed.mjs --pkg <name>` 重建产物并跑包级校验；合入前跑根目录 `pnpm run check`。
