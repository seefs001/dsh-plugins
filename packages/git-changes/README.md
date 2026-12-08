# dsh-git-changes

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）输入框下方显示当前 Git 分支、未提交增删行数与变更文件数，点击打开右侧 Forge 本地变更面板（默认切到「未提交」范围），并在存在未提交改动时提供带二次确认的 **提交并推送**。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | `Change requests & worktrees`（`@deepseek-ai/dsh-experimental-forge-bundle`） |
| 数据保存 | 无 |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/git-changes"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/git-changes"
```

## 工作方式

- 订阅 `forgePanel.follow` 流，仓库状态变化时以防抖调用 `forgePanel.localDiff({ kind: 'uncommitted' })` 统计增删行数、文件数与未跟踪文件提示。
- 点击分支药丸打开右侧 `local` 变更面板，并将新开标签的默认对比范围设为 **未提交**。
- 非游离 HEAD 且存在未提交改动时，在药丸旁显示 **提交并推送** 按钮（窄屏 `<=600px` 折叠为图标）：点击后弹出确认对话框展示当前分支、仓库目录与改动统计（并支持直接打开右侧差异面板核对），确认后 Host 端校验 `sessionId` 对应的 Git 根目录、拒绝游离 HEAD / 进行中的 merge 或 rebase / 冲突 / 缺上游追踪分支，使用轻量工具模型生成英文 Conventional Commit 信息（失败时自动回退到 `chore: update <N> files`），执行 `git add -A`、`git commit` 与 `git push`。
- 可在插件 `config` 中配置 `provider`、`model`、`reasoningEffort` 与 `allowCreateUpstream`（默认 `false`）。
- 非 Git 仓库或未启用 Forge 时自动隐藏。

更多说明见[在线中文文档](https://seefs001.github.io/dsh-plugins/docs/plugins/git-changes)。
