# dsh-workspace-manager

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）中检查已保存的工作区目录状态、一步清理闲置资源，支持多项目会话挂载（`session_projects`）与 DSH-FS 只读视图投影。清理操作保留磁盘源码与历史会话。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | `workspaceRegistry`、`storageDomain` 与 Web 端 `workspaces` 服务（可选集成 `sandboxPolicy`、`systemPrompt`、`tools`） |
| 数据保存 | 多项目会话挂载记录保存在 `workspace_manager_projects` 存储域；DSH-FS 单向只读快照输出至 `~/.dsh/run/<sessionId>/view/workspaces/{mounts,inventory}.json` 与 `~/.dsh/ro/workspaces/inventory.json` |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/workspace-manager"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/workspace-manager"
```

## 用法

1. **一步式闲置清理（Clean up）**：展开侧栏，点击工作区标题栏的 **清理闲置** 图标（宿主未提供标题栏入口时，按钮在侧栏底部），也可点击工作区管理页右上角的 **清理闲置**。扫描会跳过当前正在查看的会话与工作区，分类列出失效工作区、遗留后台任务（无活跃会话仍在运行的 Job）与干净的旧 linked worktree。行尾提供固定宽度的 **移除** / **停止** 按钮，支持逐条或全部清理，执行前均需确认；无可清理项时仅弹出轻提示。每次巡检结果单向导出至 `~/.dsh/ro/workspaces/inventory.json` 及当前会话的 `~/.dsh/run/<sessionId>/view/workspaces/inventory.json`。
2. **工作区管理页**：在左侧栏打开 **工作区管理**，查看已登记的工作区名称、路径与关联会话数，支持按名称或路径过滤、点击 **检查目录** 核对路径状态（**目录存在** / **目录不存在** / **不是目录** / **无法检查**），以及勾选后批量移除失效条目。
3. **工作区选择器排序**：新会话页的 **选择工作区** 下拉列表按关联会话数从多到少排列，会话数相同时按未归档会话数排序，其余保持原顺序。
4. **多项目对话（Multi-Project）与 `session_projects`**：
   - 在 DSH 0.4+ 中，通过宿主 **编辑工作区** 配置的常驻多目录会自动同步展示在弹窗的「工作区目录」分区中（只读，可一键跳转 **编辑工作区** 修改），并自动透传给 ACP 工作台、GitHub 面板、自动审查预审规则与会话分组；插件对这些目录不重复注入路径列表，仅在其存在 `AGENTS.md` / `CLAUDE.md` 时附注文件路径提示供按需读取。
   - 在新会话顶部工具行或对话输入框左侧点击多项目图标，还可为**当前会话**临时挂载附加项目目录（最多 16 个，不影响同工作区其他会话，当轮立即生效）。可勾选已保存的工作区或手填绝对路径；宿主提供目录选择器时，还可点击 **选择目录**。会话级挂载在宿主支持 `sandboxPolicy.registerWritableRoot` 时立即扩展 `workspace-write` 可写范围，并将合并后的多目录快照单向导出至 `~/.dsh/run/<sessionId>/view/workspaces/mounts.json`。**保留 `session_projects` 工具**供 Agent 按需查询工作区与会话目录或管理会话级挂载（新增跨仓可写根只能走工具审批或界面操作，绝不从 `mounts.json` 反向加载）。

未挂载的外接硬盘或网络卷在检查时会显示为「目录不存在」，批量清理前请先核对路径列表。

更多说明见[在线中文文档](https://seefs001.github.io/dsh-plugins/docs/plugins/workspace-manager)。
