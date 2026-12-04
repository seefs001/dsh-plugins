# ACP Workbench 协作约定

## ACP 会话与交互

- `agy acp` 的工具参数可能直到 `usage_update` 后才随 `tool_call.rawInput` 一次到齐。空参数先显示 `preparing`。正文后的静默只用客户端 `acp-wait` 提示，不写持久日志，不改 `AssistantNodeView`。
- 语义匹配的工具在 `lib/native-tools.js` 映射为 DSH 原生工具，其余用 `src/client.js` 的 `ACP_TOOLVIEW_SPECS` 做披露行。
- 展示 Antigravity 的 `elicitation/create` 时，把 `qN` 与可选的 `qN_other` 合成一题，识别选项首尾的 `(Recommended)` 或 `（推荐）`。提问、权限审批、计划审批分别对齐 `QuestionComposer`、`ApprovalCard`、`PlanReviewPanel`。
- 仅顶层会话写 `provider.defaults`，模型专属选项按 `byModel` 隔离。子代理按顺序选模式：自身显式值、同路由祖先、跨路由祖先全跳过时的目标全跳过模式、目标提供方默认值。合成全跳过模式须使用底层执行模式，只自动放行非交互请求。
- ACP 没有统一订阅用量接口。只在用户操作时查询提供方的官方稳定接口，不轮询。

## 持久化与连接

- 只对落盘 `chunks` 裁剪大 `diff`，同块内剥离同一 `toolCallId` 的中间 `diff` 正文。`liveEvent` 保留原文。flush 防抖，只浅拷贝事件数组。
- 非 ACP 会话不触发 `/acp-workbench/events` 订阅。仅当会话可恢复时，按 `idleDisconnectMs` 和 `maxIdleRuntimes` 回收空闲子进程，保留 `remoteId` 供重连。

## Pi RPC

- 按 ACP 连接契约适配 `pi --mode rpc`。有提供方的模型 ID 用 `provider/id`。`_meta.piRpc` 声明系统提示追加能力并返回会话文件路径。
- 非临时连接用 `-e` 加载 `lib/pi-bridge-extension.mjs`，通过 `/__dsh_bridge` 同步执行模式（`default`、`accept-edits`、`plan`、`ask`）、系统提示追加内容、附加目录与 DSH MCP 注册。`tool_call` 需要审批时，将带 `__DSH_PERMISSION__:` 前缀的 `extension_ui_request` 转为 `session/request_permission`。
- `diagnose`、`models`、`usage` 临时探测传 `--no-session`，不加载桥接扩展，不留下空会话文件。
