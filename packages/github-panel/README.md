# dsh-github-panel

当 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）会话的工作目录关联到 GitHub 仓库，或对话中提及/手动关联 GitHub 链接时，在右侧会话面板增加 **GitHub** 分栏，展示仓库概览、对话提及、打开中的 Pull Requests、Issues 与最新发布；同时维护跨会话共享的仓库级只读缓存（`~/.dsh/ro/github/`）并提供只读 `github_fetch` 工具。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | 宿主已安装并登录 GitHub CLI（`gh auth login`） |
| 数据保存 | 企业主机列表写入 `cordis.patch.yml`（`hosts`）；手动关联写入 `github_panel` storage domain；跨会话共享只读缓存位于 `~/.dsh/ro/github/<host>/<owner>/<repo>/`；会话只读视图位于 `~/.dsh/run/<sessionId>/view/github/`；隐藏提及存于浏览器 `localStorage` |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/github-panel"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/github-panel"
```

## 工作方式

- **自动识别**：Host 读取会话当前工作目录的 Git 远端（按上游分支远端、`origin`、`upstream` 优先），未关联 GitHub 仓库、对话中也未提及 GitHub 链接且无手动关联项时分栏自动隐藏。
- **手动关联 Issue / PR**：支持在右侧面板将特定 Issue 或 PR 关联到当前会话并持久化到 DSH `storageDomain`（`github_panel`，按会话保存、自动裁剪上限）。关联选择器优先列出本对话已有提及项，其次展示当前仓库 PR 与 Issue，并支持直接粘贴 GitHub 链接、`owner/repo#123` 或 `#123` 关联任意（含已关闭或跨仓库）条目；面板列表完整折行展示标题，不再省略截断。
- **对话提及提取与定位**：自动扫描当前会话消息中提及的 GitHub 链接（Issue / PR）、跨仓库简写（`owner/repo#123`）以及同仓库编号（`#123`、`PR #123`、`Issue #123`），经批量 GraphQL 解析实时状态、正文、评论与文件概览（含已关闭 / 已合并项），优先列在 **对话提及** 分组中；悬停可预览提及原句，点击行内定位图标或菜单中的「定位到对话提及处」可直接滚动并高亮对话中的原文位置（多处提及可循环定位，历史轮次按需加载）。
- **右侧会话面板**：使用原生分栏与行样式展示仓库信息、对话提及项、打开中的 PR、Issue 和 Latest Release，支持悬停详情卡与长列表折叠；点击任意条目或分组标题直接在新标签页打开对应的 GitHub 页面。
- **快捷菜单操作**：通过每行右侧的 `…` 菜单让 Agent 审查 PR / 排查 Issue、引用链接到输入框或复制链接。
- **企业主机支持**：可在 DSH Web 的 **设置 → GitHub** 直接编辑 GitHub Enterprise 主机名列表，或在 `cordis.patch.yml` 的 `config.hosts` 中配置（默认 `["github.com"]`）。

## GitHub、Git 与 SSH 调用记录

点击顶部的活动提示，或在 **设置 → GitHub** 打开调用记录，查看并发操作、排队项、会话来源和最近 20 条结果。切回标签页时会重新读取状态。命令执行中不代表 1Password 正在等待确认，成功也只表示命令正常退出。

该功能依赖本机包装器写入 `~/.local/state/gh-op-tty/runtime/*.json` 和 `calls.jsonl`，不会自动安装包装器或读取密钥。SSH 包装器可传入 `cmdSummary: "ssh <主机别名>"`、`callerMeta.sessionId`、`startedAt` 和可选的 `deadlineAt`（Unix 毫秒）。不要记录远程命令、登录名、凭据或连接参数。直接调用系统二进制或未接入的 SSH 客户端不在覆盖范围内。

## DSH-FS v2 只读缓存与 `github_fetch`

- **跨会话仓库级只读缓存（`~/.dsh/ro/github/<host>/<owner>/<repo>/`）**：
  - `index.json`（缓存索引与 `fetchedAt`）、`overview.json`（5m TTL）、`prs/<num>/detail.md`、`prs/<num>/checks.json`（30s TTL）、`issues/<num>/detail.md`。
  - 每仓库 LRU 上限 100 PR + 100 Issue，过期保留旧内容不删并通过 `fetchedAt` 标明新鲜度；目录严格只读、绝不注册可写根。
- **会话只读视图（`~/.dsh/run/<sessionId>/view/github/`）**：输出 `repo.json`（含共享 `cacheRoot` 路径）、`links.json` 与 `mentions.json`（3m 缓存），会话归档时清理。
- **只读工具 `github_fetch`（`codemode` 默认可用）**：接收 `{ kind: "overview" | "pr" | "issue" | "checks", number?, repo?, force? }`，遵守 `hosts` 白名单且永不修改 GitHub；与面板加载、`agent/pre-step` 提及解析、手动关联四路统一写入共享缓存，返回摘要及本地只读文件路径。

更多说明见[在线中文文档](https://seefs001.github.io/dsh-plugins/docs/plugins/github-panel)。
