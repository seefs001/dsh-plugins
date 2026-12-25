# dsh-prompt-optimizer

在 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）输入框发送按钮左侧提供一键提示词优化，支持流式审阅、Diff 对比、局部选中替换、快捷追改，以及动态读取本机 `/poteto-help`、`/sharpen` 等 Skill 作为优化规则。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/prompt-optimizer"
```

## 用法

- **一键触发**：在输入框写完草稿后，点击发送按钮左侧的星光按钮（或聚焦输入框按 `Cmd/Ctrl + Shift + E`），按默认模式立即在输入框上方 Dock 展开流式优化卡片。
- **局部选中优化**：先框选输入框中的某一段文字再点击优化，仅重写选中片段并通过编辑器选区原子替换，保留其余文本与引用。
- **审阅、对比与微调**：
  - 默认展示可直接编辑的优化正文，点击顶部「对比」切换原生 Diff 视图。
  - 点击顶部模式胶囊可切换其他模式，始终基于原始草稿重新生成，避免多次改写失真。
  - 点击「微调」可输入一句追改要求（如“更简洁”“不要改测试文件”）原地再润色。
  - 点击主按钮「替换输入框」（或 `Cmd/Ctrl + Enter`）安全回填，不擅自自动发送；回填后提供一键「撤销恢复原文」条。`Cmd/Ctrl + Shift + Enter` 可直接替换并发送。
  - 若优化期间下方草稿发生了改动，插件会提示确认或改用「改为追加」，防止覆盖新输入内容。
- **深度集成 `/poteto-help` 与本机 Skill**：
  - **Poteto（默认）**：自动通过 `ctx.skills` 动态读取本机已安装的 `poteto-help` 与 `references/prompting.md`，按「目标 + 可验收完成标准 + 验收证据 + 约束」重构提示词；未安装时自动回退内置规则。
  - **深度锐化**：动态读取本机 `sharpen` Skill（未安装时回退内置规则），让任务更深入而不是盲目做大。
  - **清晰表达**：内置通用清晰化规则，理顺结构并保持原有范围。
  - **结构化建议胶囊**：推荐搭配的 `/skill` 前缀（如 `/poteto-mode`）与可选缺失验收项以独立胶囊展示在正文下方，点击才拼入正文，不把解释话术混入提示词。
- **自定义模式与专用模型**：在 DSH 设置 ->「提示词优化」或输入框右侧模式菜单中，可设置默认模式、开关「默认参考最近几轮对话」、单独指定更快的优化模型，或新建绑定任意本机 Skill / 自定义指令的模式。

## 原版与扩展版兼容

全部依赖 DSH 标准插槽（`conversation.input.right`、`conversation.input.dock`、`settings.section`、`settings.section.icon`）与标准服务（`webServer`、`connection`、`llm` 及可选 `sessions`、`sessionQuery`、`modelController`、`skills`、`configEditor`），原版 DSH 与扩展版体验一致。配置优先写入当前 profile 的 `cordis.patch.yml`，在无 `configEditor` 环境下自动回退 `~/.dsh/prompt-optimizer.json`。
