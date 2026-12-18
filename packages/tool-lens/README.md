# dsh-tool-lens

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）聊天流中的工具调用行添加直达右侧栏的快捷操作。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/tool-lens"
```

## 支持的工具行

| 工具 | 快捷操作 |
| --- | --- |
| `skill` | 点击技能名在右侧文件侧栏打开对应 `SKILL.md`，点击行展开指令正文 |
| `read` / `edit` / `write` / `apply_patch` | 启用 Forge 时，行尾显示 **查看变更**（多文件补丁显示文件列表），点击在右侧 Git 变更面板定位并展开对应文件；命中 DSH-FS 看板、奏折、画布、角色、话术、Paseo、会话分组或 ACP 路径时，额外提供直达对应面板或画布标签页的快捷按钮 |
| 文件预览顶栏与右键菜单 | 右键点击工具行或展开列表中的文件时，按会话当前的本地目录解析相对路径。在右侧文件预览打开上述 DSH-FS 文件时，预览顶栏（及无法预览的空态）、文件与标签页右键菜单均提供一键进入对应功能面板并定位到具体条目的入口 |
| `github_fetch` / `paseo_sync` | 提供 24px 单行语义摘要，并附带一键打开本地缓存或工作副本文件的快捷按钮 |
| `grep` / `glob` | 行尾显示命中文件按钮或列表，点击打开文件并定位到首个命中行 |
| `web_search` / `web_fetch` | 行尾显示来源链接或列表，默认在右侧 Browser 面板打开（`Cmd`/`Ctrl` 点击在新标签页打开） |
| `subagent` / `send_message` / `interrupt_agent` | 点击在右侧面板打开对应子代理对话（不含 `external` 外部子代理） |
| `bash`、`job_output`、`terminal_read`、`workflow`、`lsp`、`cordis_inspect`、`session_*` | 输出被写入 spill 文件时，行尾显示 **完整输出** 按钮，点击在右侧预览完整文件 |
| 同次请求批量调用（`>= 2` 次） | 在同一 `step` 并发的整批工具行首尾自动插入紧凑起止标线（**同次请求 · 批量 N 次**），点击可跳转轨迹查看该次请求；独立单次请求保持原样不增噪 |

仅在浏览器端运行，无独立配置与存储；停用后恢复内置工具行视图。

详细文档见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/tool-lens)。
