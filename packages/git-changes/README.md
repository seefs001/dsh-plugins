# dsh-git-changes

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）输入框下方显示当前 Git 分支、未提交增删行数与变更文件数，点击打开右侧 Forge 本地变更面板（默认切到「未提交」范围），并在存在未提交改动时提供带二次确认的 **提交并推送**。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | `Change requests & worktrees`（`@deepseek-ai/dsh-experimental-forge-bundle`） |
| 数据保存 | 浏览器按会话保留推送失败收据（仓库目录、分支、提交号、主题、远端名和核对摘要，不存远端 URL）；续推成功或移除收据后清除。 |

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
- 非游离 HEAD 且存在未提交改动时，在药丸旁显示 **提交并推送**（窄屏折叠为图标）。确认框核实仓库目录、分支、HEAD、推送目标、是否新建上游和全部已暂存、未暂存、新文件。文件过多可分批展开。查看差异后可从工具栏或药丸 **返回确认**，重新核对时只列变化项，可切回全部文件。
- 预览失败不能提交。Host 拒绝游离 HEAD、进行中的 merge 或 rebase、冲突和未核实的推送目标。轻量工具模型生成英文 Conventional Commit 信息（失败时回退到 `chore: update <N> files`）。在 `git add -A` 前复核审阅摘要，暂存后核对实际文件范围和内容，漂移时停止并要求重审。已完成的暂存不会自动回滚。
- 提交后只向确认的远端分支推送本次提交。若推送失败，**已提交，未推送** 收据在工作区干净后仍可打开。核实仓库、分支、提交与远端后可 **仅推送**，不会再次暂存或提交。若已手动推送可移除收据；浏览器禁用本地存储时收据仅在当前页面有效。
- 可在插件 `config` 中配置 `provider`、`model`、`reasoningEffort` 与 `allowCreateUpstream`（默认 `false`）。
- 非 Git 仓库或未启用 Forge 时自动隐藏。

更多说明见[在线中文文档](https://seefs001.github.io/dsh-plugins/docs/plugins/git-changes)。
