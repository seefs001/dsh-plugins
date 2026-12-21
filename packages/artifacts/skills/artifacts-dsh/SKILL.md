---
name: artifacts-dsh
description: 在 DSH 中选择、创建、续改或交付叠作 Foldwork 作品，查找会话或项目里的旧稿，用官方 CLI 或 MCP 编辑，并在对话中展示或运行。
---

# 在 DSH 交付作品

## 先确定作品

- 用户只需解释、代码片段或仓库改动时，直接回答或改文件。需要独立阅读、协作、批注、送审或运行的成品时才用作品。
- 「继续改」「打开上次的」先用 `artifact_context({scope:"session"})`。跨会话找同项目作品用 `scope:"project"`。`items` 最新在前，按标题、任务和用户指向选 `id`，有歧义时确认。这里是交付记录，当前内容与 `rev` 以官方服务为准。只展示已有作品就跳到「交付」。
- 只接受当前受信服务的裸作品 ID，或核对来源完全一致后从 `/a/<id>` 提取。不同来源不能套用同一 ID。只在用户授权的工作区写入；送审、公开分享、发布或开放宿主数据另按用户授权执行。

## 选一种编辑方式

有本地源文件或要连续改稿，优先用官方 CLI。需要按实体操作、查资料、处理批注或派发，用 `seefs_artifacts` MCP。一次写入只走一个入口。选读对应 Skill，已读的不重复加载：

- [artifacts-memorial](../artifacts-memorial/SKILL.md)：文档、决策简报、比稿和送审。
- [artifacts-live](../artifacts-live/SKILL.md)：TSX 微应用、HTML 原型、SVG、实时看板。
- [artifacts-canvas](../artifacts-canvas/SKILL.md)：画布、截图和方案排布。
- [artifacts-notebook](../artifacts-notebook/SKILL.md)：工作区资料、引用和派生作品。
- [artifacts-feedback](../artifacts-feedback/SKILL.md)：锚点批注、只问、退改和侧聊。收到派发先按协议领取和消费。

### 官方 CLI

直接调用 `foldwork`（旧命令 `seefs-artifacts` 仍可用），或在用户指定的可信仓库用 `bun <仓库>/packages/cli/src/index.ts`。认证交给 CLI，不读取、传递或打印凭据，不自行改服务地址或登录。没有 CLI 或无法核对服务时使用官方 MCP。

1. `help` 查本机命令，`list --workspace <工作区ID> --json` 查作品。新建前对 Markdown、TSX、HTML、SVG 或画板 JSON 用 `check <文件>`，通过后 `create <文件> --workspace <工作区ID> --tx-id <UUID> --dir <空目录>`。保存返回的 `id`、`rev` 和工作副本。
2. 续改同一作品，复用已有工作副本或 `pull <id> --dir <空目录>`。核对 `frozen` 和基线。只改相关源码或 `board.json`，同一属性只改一处，保留工作副本元数据。
3. `check <目录>` 后用 `diff <目录>` 核对变更，无变化不提交。有变化用 `push <目录> --summary <说明>`，核对 `committedRev`。冲突或冻结时保留本地修改。冲突时另拉新目录，合并自己的差异并重新检查；冻结时停止改写。

### 官方 MCP

下文和专项 Skill 中的 `workspace_list`、`entity_query`、`artifact_mutate` 等都属于 `seefs_artifacts`。原生 Pi 的 codemode 示例为 `await tools.mcp__seefs_artifacts__entity_query({spaceId:id})`。ACP 代理用 `dsh_mcp.call_tool({server:"seefs_artifacts",tool:"entity_query",arguments:{spaceId:id}})`。

- 新建用 `workspace_list({})` 确认工作区，用 `plugin_catalog` 核对实体属性，再按专项 Skill 一次提交完整 `initialGraph`。记录 `artifact_mutate` 返回的 `spaceId`、`rev` 和 `entityIds`。
- 修订先 `entity_query({spaceId:id})`，核对当前 `rev`、`frozen`、目标实体和协作者。冻结则停止。用 `artifact_mutate({spaceId:id,baseRev:rev,txId,summary,ops})` 仅提交差异，保留无关实体和属性。冲突先读最新图与 `entity_query({spaceId:id,view:"diff",fromRev:rev})`，合并后再提交。
- 每次逻辑写入用新 UUID 作 `txId`。超时先查结果，重试沿用原请求和原号，不切换入口重复创建。

## 连接项目数据

用官方 SDK，不请求工作区地址、令牌或后台路径。把应用实际订阅的键放在最后一次交付的 `sources` 数组。新版本不再需要数据时明确传 `[]`。加载中、未授权、来源不可用和空数据分别呈现。先说明要读什么，连接由用户决定。

- `useHostData("project.tasks")` 读当前会话计划，用户也能改选项目任务板。另有 `project.sessions`、`project.git` 和 `project.schedules`。
- `useCanvasFile("workspace://report.json")` 对应 `file:workspace://report.json`；`useCanvasGlob("workspace://*.csv")` 对应 `glob:workspace://*.csv`。实际文件由用户选择，只能请求根目录文件名或单后缀通配，支持 json、csv、txt、md。
- DSH 通过相同的文件接口提供只读 JSON。例：`useCanvasFile("workspace://dsh/board.json")` 配 `sources:["file:workspace://dsh/board.json"]`。数据分别为 `board.json` 的 `{project,tasks}`、`agents.json` 的当前会话子代理 `[{id,status}]`、`github.json` 的 `{repo,issues,pullRequests}` 和 `pulse.json` 的 `{routerMode,counts,desks,alertCount}`。后两项分别需要 GitHub 面板和事件路由，pulse 是全局摘要，仅在用户明确需要时申请。不要将数据写入作品源码或默认发布。
- 只在展示时用一次 `artifact_present`，不会自动批准数据请求。提示用户点「连接数据」，预览和选择同步范围，并在作品内「连接与收集 → 应用权限」授权当前应用版本。

正文在嵌入视图中按子实体显示。文稿用 `core/document` 做根，正文放在按 rank 排序的 `core/prose` 子实体的 `props.text` 中。不要只写根节点的 markdown，也不要重复两份正文。

## 交付

1. 用 CLI `pull <id>` 或 MCP `entity_query({spaceId:id})` 回读核对版本和成品。静态检查不代表已实际运行。CLI 用 `id`，MCP 用 `spaceId`，都不是实体、工作区或送审编号。
2. MCP 和 CLI 都在最后显式调用 DSH 的 `artifact_present({id,title,rev})`，不为中间草稿打开预览。只传刚核实的标题和版本。原生 Pi 用 `await tools.artifact_present({id,mode:"full"})`，ACP 代理用 `dsh_mcp.call_tool({server:"dsh_tools",tool:"artifact_present",arguments:{id}})`。`artifact_context` 也属于 DSH，不属于官方 MCP。
3. `mode` 选 `full` 完整展示、`compact` 紧凑引用或 `run` 运行微应用。仅在关联具体任务时传 `taskId`。按实际授权在 `sources` 里列出所需数据源，如 `["project.tasks"]`，无需数据就省略。交付不等于送审、发布或授予访问权。
4. 告知用户作品内容、改动和实际验证范围。交付失败时保留已保存的 ID 与受信链接，说明未展示的原因，不重新创建。
