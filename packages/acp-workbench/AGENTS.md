# dsh-acp-workbench 协作约定

## 流式桥接与工具映射（`lib/native.js`、`lib/native-tools.js`、`lib/client.js`）

- 上游 `agy acp` 不流式上报工具参数，仅在整步结束（`usage_update` 之后）一次性发出带完整 `rawInput` 的 `tool_call`。空参数 `tool_call` 先通过 `preparingToolName` 立即进入 DSH `preparing` 态；正文后的长时间静默由前端 `acp-wait` 会话节点提示，不写持久日志、不改写原生 `AssistantNodeView`。
- 工具映射分两层：可语义对齐 DSH 原生工具的放 `lib/native-tools.js`（如 `update_steps` 映射到 `todo_write`、`manage_task` 映射到 `job_*`、`manage_subagents` 映射到 `list_agents` / `interrupt_agent`），其余放 `lib/client.js` 的 `ACP_TOOLVIEW_SPECS` 自定义披露行。

## 交互卡片、模式记忆与订阅用量（`lib/client.js`、`lib/native.js`、`lib/manager.js`、`lib/subscription.js`）

- 提问与审批对齐原生组件：`elicitation/create` 中 Antigravity 会把自定义回答拆成配对字段 `qN` + `qN_other`，选项可能含 `(Recommended)` / `（推荐）` 前后缀，需合并展示并对齐 DSH `QuestionComposer`；权限审批、计划审批分别对齐 `ApprovalCard`、`PlanReviewPanel`。
- 模式与模型选项持久化在 `provider.defaults`（含 `byModel`）：仅顶层用户会话写入（`origin === 'subagent'` 的子代理不污染全局默认），子代理按「自身显式模式 → 同路由祖先会话 → `provider.defaults`（跨路由祖先为全跳过时回退目标全跳过模式）」继承；对未原生宣告全跳过模式的提供方，统一注入合成模式 `bypass-permissions`（底层切至非规划执行模式，其中 Antigravity 切至 `accept-edits` 以避免 `auto` 强制开启终端沙箱，并在宿主侧自动放行非交互式权限请求）。
- 订阅用量无统一 ACP 标准，统一通过 `lib/subscription.js` 走各提供方的官方稳定接口并仅在用户交互触发时查询，不做后台轮询。

## 存储、连接与子进程生命周期（`lib/store.js`、`lib/manager.js`、`lib/client.js`）

- `chunks` 落盘裁剪 >32 KB 的大 `diff` 并剥离同 chunk 内同 `toolCallId` 的中间态重复 `diff`（`liveEvent` 保持原文）；flush 使用浅数组拷贝与防抖，避免整块 `structuredClone`。
- 非 ACP 会话不连接 `/acp-workbench/events` SSE；可恢复的空闲子进程受 `idleDisconnectMs` 与 `maxIdleRuntimes` 自动回收，保留 `remoteId` 供透明重连。

## Pi RPC 桥接约定（`lib/pi-rpc.js`、`lib/pi-bridge-extension.mjs`）

- `pi --mode rpc` 通过 `PiRpcConnection` 适配为与 `AcpConnection` 同契约的客户端，规范化模型 ID 为 `${provider}/${id}`，通过 `_meta.piRpc` 声明系统提示追加与会话文件能力。
- 非临时探测连接自动挂载 `lib/pi-bridge-extension.mjs`（`-e`），经 `/__dsh_bridge` 同步执行模式（`default` / `accept-edits` / `plan` / `ask`）、追加系统指令、附加目录及 DSH MCP 服务器注册，并在 `tool_call` 中将权限审批映射为 `extension_ui_request`（`__DSH_PERMISSION__:`）回传至 ACP `session/request_permission`。
- 临时探测（`diagnose` / `models` / `usage`）附加 `--no-session` 且不挂载桥接扩展，避免产生空会话文件。
