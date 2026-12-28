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
- **只读工具 + Skill 多轮代理循环**：
  - 开启「工具与技能」（`Poteto`、`深度锐化` 及绑定 Skill 的自定义模式默认开启，`清晰表达` 默认纯文本速改，审阅卡片顶栏可一键切换）后，优化器会在侧通道运行多轮只读代理循环，内置 `skill`、`list_skills`、`read_file`、`list_dir`、`search_files` 五个只读工具（严格限定工作区与已加载 Skill 目录，拒绝敏感路径，绝不写文件或执行命令）。
  - **Poteto（默认）**：以真实 `<skill_content name="poteto-help">` 形式注入本机 `poteto-help`，同时预加载 `references/prompting.md`、`references/recipes.md` 与当前环境/项目验证技能状态（`~/.dsh/pstack-models.md`、`verify-*` 及形式化验证技能），让模型直接按 `/poteto-help` 的真实口径选出应使用的 `/skill`（如 `/poteto-mode`、`/verify-*`、`/how` + `/why`、`/interrogate`、`/architect` 等）写进可发送的优化正文，并在卡片中明确列出每个推荐 Skill 及其选用理由；未安装时自动回退内置规则。
  - **深度锐化**：以真实 `<skill_content name="sharpen">` 注入并可查阅工作区一手源码，让任务更深入而不是盲目做大。
  - **工具轨迹展示**：优化过程中实时显示每一步工具与 Skill 调用，完成后自动折叠为单行摘要，点击可展开核对。
  - **推荐 Skills 与缺失补充**：推荐使用的 `/skill` 列表及其理由直接展示在正文下方（已写入正文的标记为激活态，点击可一键切换或插入/替换），可选缺失验收项以胶囊展示，不把解释话术混入提示词正文。
- **自定义模式与专用模型**：在 DSH 设置 ->「提示词优化」或输入框右侧模式菜单中，可设置默认模式、开关「默认参考最近几轮对话」、单独指定更快的优化模型，或新建绑定任意本机 Skill / 自定义指令的模式。

## 原版与扩展版兼容

全部依赖 DSH 标准插槽（`conversation.input.right`、`conversation.input.dock`、`settings.section`、`settings.section.icon`）与标准服务（`webServer`、`connection`、`llm` 及可选 `sessions`、`sessionQuery`、`modelController`、`skills`、`configEditor`），原版 DSH 与扩展版体验一致。配置优先写入当前 profile 的 `cordis.patch.yml`，在无 `configEditor` 环境下自动回退 `~/.dsh/prompt-optimizer.json`。
