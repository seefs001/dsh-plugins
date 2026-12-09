# dsh-cheat-sheet

将 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的「技能速查」重构为统一的**技能中心（Skill Hub）**，包含输入框常驻技能芯片条、双语增强 `/` 菜单、工作流配方与草稿建议、本会话技能实时观测以及 `SKILL.md` 全文资产管理。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | `@deepseek-ai/dsh-storage-domain` |
| 可选中文说明 | `~/.agents/skills/short-descriptions.zh.json` |
| 数据保存 | 可写偏好 `~/.dsh/fs/prefs/cheat-sheet.yaml` + 只读用量镜像 `~/.dsh/ro/prefs/cheat-sheet-usage.json`（保留旧 `cheat_sheet` 域作回滚） |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/cheat-sheet"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/cheat-sheet"
```

## 功能

- **常驻模式开关与快捷芯片条（`conversation.input.dock`）**：
  - 将高频模式型技能（如 `/poteto-mode`）设为全局常驻或仅当前会话常驻；发消息时自动幂等附带缺失的 `/skill`（跳过空消息、命令模式与已手写的同名技能），点击芯片即可在当前会话一键暂停或恢复。
  - 置顶与高频手动技能以轻芯片就地展示，点击为下条消息单次附带，发送成功后自动清空。
  - 根据输入框草稿实时静默推荐 1 到 2 个匹配的已装技能（虚线芯片），不弹窗不打断。
- **双语增强 `/` 技能菜单**：
  - 保留原生「添加 / 指令」在上方，在「技能」分组内按「常驻 / 置顶 > 手动 `/skill` 调用次数 > 原序」排序，已静默技能默认折叠且仍可按名搜到。
  - 直接在 `/` 下拉列表展示 `[常驻]` / `[置顶]` 标记、`short-descriptions.zh.json` 中文短说明与手动次数，并支持输入中文关键词直接检索技能。
- **工作流阶段路由与自定义配方**：
  - 侧栏**技能中心**按规划、编码、排障、文档、验证 5 个阶段聚合当前会话实际可用的技能。
  - 内置 5 套常见工作流配方并支持创建、编辑、删除自定义配方（绑定技能组与可选起手提示词），一键附带并跳转回当前会话输入框。
- **会话技能观测与 `SKILL.md` 资产治理**：
  - 在会话侧栏（`conversation.session.panel.section`）实时展示当前会话的常驻技能与已加载技能（区分手动 `/skill` 与 Agent 自动调用次数），点击直达源文件或全文查看器。
  - 技能中心提供可用数、全局常驻数、活跃数、0 次沉默数四项体检指标，分离展示手动与自动调用次数，支持一键常驻、置顶、静默及阅读完整 `SKILL.md` 正文（渲染预览 / 源码切换、复制路径、右侧栏打开）。
- **DSH-FS v2 读写分离存储**：
  - 可写文件 `~/.dsh/fs/prefs/cheat-sheet.yaml` 支持 `{ pinned, sticky?, muted?, recipes? }`（兼容仅有 `pinned` 的旧文件）；只读用量镜像 `~/.dsh/ro/prefs/cheat-sheet-usage.json` 单向导出 `{ counts, manualCounts, lastUsedAt, manualBackfilled }`。
  - `cheat_sheet` 工具支持 `state`、`pin`、`sticky`、`mute`。

详见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/cheat-sheet)。
