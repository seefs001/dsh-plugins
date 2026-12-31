<div align="center">

# dsh-plugins

43 个独立的 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）插件，覆盖模型选择、会话管理、对话阅读与工具集成。

[![CI](https://github.com/seefs001/dsh-plugins/actions/workflows/ci.yml/badge.svg)](https://github.com/seefs001/dsh-plugins/actions/workflows/ci.yml)
[在线文档](https://seefs001.github.io/dsh-plugins/) · [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) | 中文

</div>

> [!IMPORTANT]
> **本仓库已归档，不再继续活跃维护。**
>
> 所有后续开发已整体迁入 **[seefs001/deepseek-harness](https://github.com/seefs001/deepseek-harness)**，直接以单仓形态内置交付，不再单独维护外部插件及原版兼容层：
>
> - **34 个插件迁入 `workbench/*`**：通过 `seefs001/deepseek-harness` 内置的 `@deepseek-ai/dsh-workbench` 开箱即用。
> - **6 个插件并入核心包**：`keep-awake`（`web-app`）、`quote-jump`（`message-quotes`）、`session-jump`（`ui-reference`）、`subagent-model`（`tool-subagent`）、`subagent-peek`（`ui-subagent`）、`tool-lens`（`ui-tool`）。
> - **3 个插件停止独立维护**：`service-tier`、`ai-mascot`、`recent-sessions` 不再作为独立插件保留。
>
> 本仓库现有代码仅保留作历史参考。如需获取最新代码、功能更新与使用方式，请前往 [seefs001/deepseek-harness](https://github.com/seefs001/deepseek-harness)。

## 概览

每个插件位于 `packages/<name>`，可单独安装、启用、停用和移除。

- **Host**：运行在 DSH 后端进程。
- **Web**：运行在 `dsh web` 浏览器界面。
- **Host + Web**：包含两端。

## 原版与扩展版 DSH

使用原版 DSH 0.3.0-rc.4 时，在 **会话分组** 管理分组，在 **Herdr** 面板切换终端，点击输入框或已发送消息里的 `@会话` 标签跳转。提供额外侧栏和聊天插槽的宿主还会显示快捷入口。详见[原版与扩展版的功能差异](apps/docs/content/docs/compatibility.mdx)。

## 插件目录

### 模型与审查

| 包 | 作用 | 运行位置 |
|---|---|---|
| [`dsh-model-favorites`](packages/model-favorites) | 在模型列表中为常用模型加星收藏，顶部自动置顶收藏分组，并在模型菜单中一键切换与排序。 | Host + Web |
| [`dsh-model-reference`](packages/model-reference) | 输入 `#` 插入模型标签，携带该模型上次的推理强度和快速模式。 | Host + Web |
| [`dsh-service-tier`](packages/service-tier) | 为 OpenAI Responses 请求切换快速（`priority`）或超快（`ultrafast`）档位。 | Host + Web |
| [`dsh-subagent-model`](packages/subagent-model) | 在子代理输入框右下角显示其记录的模型和推理强度。 | Web |
| [`dsh-auto-review-model`](packages/auto-review-model) | 为 Auto review 单独指定模型和提示词，并查看会话审查日志。需要 `@deepseek-ai/dsh-experimental-auto-review`。 | Host + Web |
| [`dsh-roles`](packages/roles) | 在侧栏管理带系统提示词与专属技能的角色，按会话切换或通过 `#` 快捷引用。 | Host + Web |

### 会话与工作区

| 包 | 作用 | 运行位置 |
|---|---|---|
| [`dsh-recent-sessions`](packages/recent-sessions) | 将 `@` 菜单中的会话按最近活动倒序排列。 | Web |
| [`dsh-session-groups`](packages/session-groups) | 管理会话分组和组内置顶，通过 Host 跨浏览器同步。 | Host + Web |
| [`dsh-task-board`](packages/task-board) | 借鉴 Orbit 设计的本地优先看板与列表任务台，支持自定义阶段与标签、子任务、富文本图片附件、对话双向绑定、DSH-FS 文件同步（`~/.dsh/fs/board/`）与上下文指针注入。 | Host + Web |
| [`dsh-chief-of-staff`](packages/chief-of-staff) | 对话优先的全局任务总控（`/chief-of-staff`），提供右侧实时态势雷达、双轨派发、换班在途交接、宿主机硬护栏、工作台 Wiki 整理与自动复盘队列。 | Host + Web |
| [`dsh-compute`](packages/compute) | 沿用本机模型在 ComputeSDK 远程工作区开发，操作交互终端或续接托管任务。 | Host + Web |
| [`dsh-workspace-manager`](packages/workspace-manager) | 检查已保存的工作区目录，并在侧栏底部提供一步式闲置清理框（失效工作区、遗留后台任务与干净旧 worktree）。 | Host + Web |
| [`dsh-open-in-default`](packages/open-in-default) | 在会话顶栏放置记忆默认编辑器的双半区按钮：点击主按钮直接打开目录，下拉箭头仅切换默认编辑器不立即打开。 | Web |
| [`dsh-branch-switcher`](packages/branch-switcher) | 新会话发第一条消息前直接切换已有本地分支。需要 Change requests & worktrees。 | Host + Web |
| [`dsh-git-changes`](packages/git-changes) | 在输入框下方显示当前分支和未提交改动统计，点击打开右侧 diff，并支持一键生成提交信息并提交推送。需要 Change requests & worktrees。 | Host + Web |
| [`dsh-github-panel`](packages/github-panel) | 会话关联 GitHub 仓库或提及链接时，在右侧会话面板展示概览、PR、Issue 与发布，维护跨会话仓库级只读缓存（`~/.dsh/ro/github/`）并提供只读 `github_fetch` 工具。需要 `gh` CLI。 | Host + Web |
| [`dsh-keep-awake`](packages/keep-awake) | DSH Host 运行期间阻止 macOS 闲置休眠。 | Host |

### 对话阅读

| 包 | 作用 | 运行位置 |
|---|---|---|
| [`dsh-diagram-preview`](packages/diagram-preview) | 在对话中预览 Mermaid、Graphviz、ECharts 和 SVG 图表，支持放大、导出 PNG/SVG 与切回源码。 | Web |
| [`dsh-live-ui`](packages/live-ui) | 在对话中通过独立 MoeJS（`v0.2.0-alpha.5`）纯 Go 沙箱与 DSH 原生原语流式渲染 ```` ```live-ui ```` 交互界面（滑块、分步器、交互图解、实时对比与表格），流式输出期间即可交互并保持状态。 | Host + Web |
| [`dsh-patch-preview`](packages/patch-preview) | 在右侧文档预览栏以多文件代码审查视图渲染 `.patch` 和 `.diff` 文件（行内/并排切换、语法高亮、路径过滤、大补丁渐进渲染），并为其他插件暴露共享 `PatchViewer` 懒加载桥接。 | Web |
| [`dsh-artifacts`](packages/artifacts) | 用叠作 Foldwork 官方 MCP、Skills 或 CLI 创作，在对话中交付作品，按需连接任务和项目数据。 | Host + Web |
| [`dsh-side-chat`](packages/side-chat) | 在右栏沿用主聊预设独立 `/btw` 追问，自动导出只读归档并按需将引用带回主聊草稿。 | Host + Web |
| [`dsh-quote-jump`](packages/quote-jump) | 把用户消息中的引用渲染为可点击块，点击跳回原文并高亮。 | Web |
| [`dsh-session-jump`](packages/session-jump) | 点击消息或输入框中的 `@会话` 标签，弹出选择器在右侧栏、浮窗或主窗口打开目标会话，并支持记住默认方式。 | Web |
| [`dsh-annotations`](packages/annotations) | 给 Git 改动、AI 回复和自己的消息做标注，在输入框上方托盘管理并在下一轮通过 `agent/pre-step` 自动隐式注入上下文。 | Host + Web |
| [`dsh-tool-lens`](packages/tool-lens) | 在工具调用行直接打开技能文件、完整输出、搜索命中文件和子代理对话。 | Web |
| [`dsh-subagent-peek`](packages/subagent-peek) | 在主会话顶栏显示子代理计数与实时运行/待处理状态胶囊，点击弹出派生树速览并一键跳转或侧栏打开。 | Web |
| [`dsh-message-actions`](packages/message-actions) | 回复旁的 **Wait, what?** 用独立模型调用解释回复内容。 | Host + Web |
| [`dsh-message-edit`](packages/message-edit) | 悬停自己的消息即可就地改写或分叉重发。 | Host + Web |
| [`dsh-ai-mascot`](packages/ai-mascot) | 右下角可拖拽的 GPT / Claude 小伙伴，跟随当前对话状态活动。角色素材另有非商业条款。 | Web |
| [`dsh-acp-workbench`](packages/acp-workbench) | 在 DSH 会话中直接运行 Grok Build、Antigravity、Claude Code 等本机 ACP CLI，或委派可续聊子代理。外部 CLI 不受 DSH 沙箱限制。 | Host + Web |

### 工具与集成

| 包 | 作用 | 运行位置 |
|---|---|---|
| [`dsh-prompt-optimizer`](packages/prompt-optimizer) | 在输入框右侧一键优化草稿或选中片段，支持动态读取 `/poteto-help`、`/sharpen` 等本机 Skill 或自定义规则，发送前流式审阅与 Diff 对比。 | Host + Web |
| [`dsh-prompt-shortcut`](packages/prompt-shortcut) | 在 DSH Host 跨浏览器收藏常用话术，支持导入导出与 `/snippets`，搜索后插入光标处。 | Host + Web |
| [`dsh-cheat-sheet`](packages/cheat-sheet) | 搜索会话技能、置顶常用项、按实际使用次数排序并直接插入 `/命令`，同时将 `/` 菜单中的技能按手动调用次数从多到少排列。 | Host + Web |
| [`dsh-web-access`](packages/web-access) | 提供 `grok_search`（网页与 X）和 `openai_search`，复用已有 Responses provider 的托管搜索。 | Host + Web |
| [`dsh-image-gen`](packages/image-gen) | 提供 `openai_image` 和 `grok_image`，复用已有 Responses provider 生成并保存图片。 | Host + Web |
| [`dsh-pi-tools`](packages/pi-tools) | 独立的 `pi` 预设：Pi 原版工具、MoeJS `codemode`、DSH-FS 写前校验与沙箱可写根授权、会话工具选择器与 MCP 刷新。 | Host + Web |
| [`dsh-pi-mcp`](packages/pi-mcp) | 共享 Pi 的 `~/.pi/agent/mcp.json` 到 DSH，修改热同步并在设置页开关各服务。 | Host + Web |
| [`dsh-paseo-hub`](packages/paseo-hub) | 把 DSH Host 注册为 Paseo Hub daemon 运行触发，通过 `~/.dsh/fs/paseo/` 本地 GitOps 副本与审批门控的 `paseo_sync` 管理触发与配置。 | Host + Web |
| [`dsh-herdr`](packages/herdr) | 对接本机 `herdr-core`（`hc`）持久化终端、OSC 7501 智能体状态树与跨机 SSH，提供全宽分屏、右侧栏停靠、手机输入栏与 Peek 浮窗。 | Host + Web |
| [`dsh-bark-notify`](packages/bark-notify) | 智能体提问、提交计划或请求权限审批时通过 Bark 推送到手机，并记录脱敏推送审计日志。 | Host + Web |
| [`dsh-event-router`](packages/event-router) | 统一归并插件事件并提供四级降噪、防回声三态急停、签名出站 Webhook 与粗粒度总控门面工具（`dsh_pulse`/`dsh_inspect`/`dsh_act`/`dsh_propose`）。 | Host + Web |
| [`dsh-config-backup`](packages/config-backup) | 将 Host、插件配置及白名单化的 DSH-FS 持久文件（`~/.dsh/fs/`）导出为单个可迁移文件（支持可选 AES-256-GCM 加密），并在侧栏页面以差异预览方式仅还原当前已装插件。 | Host + Web |

## 安装

从 GitHub 安装单个插件到目标 profile（以 `web` 为例）：

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/model-reference"
```

把 `model-reference` 换成上表任意目录名，或在 DSH Web 的 **Plugins** 页面粘贴同一条 `github:` 地址。

从本地克隆安装：

```bash
git clone https://github.com/seefs001/dsh-plugins.git
cd dsh-plugins
dsh plugin --profile web add "link:$PWD/packages/model-reference"
```

返回 `applied` 表示 Host 侧立即生效；返回 `restart-required` 需重启该 profile 的 DSH；浏览器部分在刷新页面后加载。

## 配置与数据存储

- **[叠作](packages/artifacts)**：由独立的 Foldwork 服务存储，默认地址为 `http://127.0.0.1:3173`。插件不迁移旧奏折和画布数据。

- **DSH-FS v2 本地文件树（`~/.dsh/fs/`、`~/.dsh/ro/`、`~/.dsh/run/<sessionId>/`、`<mainRepoRoot>/.dsh/shared/`）**：
  - **可写业务域（`~/.dsh/fs/`）**：`board/`（`task-board`）、`roles/`（`roles`）、`snippets/`（`prompt-shortcut`）、`prefs/{model-favorites,session-groups,cheat-sheet}.yaml` 以及 `paseo/`（`paseo-hub` 本地 GitOps 草稿）。受同步写前校验（`pi-tools`）、`fs.watch` 冲突/错误侧车与按会话 `sandboxPolicy.registerWritableRoot` 保护。
  - **宿主权威只读投影域（`~/.dsh/ro/` 与 `~/.dsh/run/<sessionId>/view/`）**：`mounts.json`、`board/runtime.json`、`prefs/cheat-sheet-usage.json`、`config/{auto-review,bark-notify,service-tiers,model-efforts,pi-tools-defaults}`、`acp/`、`paseo/`、跨会话共享 `github/<host>/<owner>/<repo>/` 缓存、`logs/{auto-review,bark-notify}` 以及会话视图 `view/{annotations,agents,github,skills,workspaces,side-chat,explanations,search-cache}`。严格单向由 Host 导出，永不反向重载为策略，永不注册为可写根。
- **profile 配置（`cordis.patch.yml`）**：`model-reference`、`service-tier`、`auto-review-model`、`git-changes`、`github-panel`（`hosts`）、`message-actions`、`web-access`、`image-gen`、`pi-mcp`（`disabledServers` / `eagerServers`）、`bark-notify`。
- **Host storage domain（`~/.dsh/storages`）**：`model_favorites`、`session_groups`、`task_board`、`roles`、`cheat_sheet`、`prompt_shortcut`、`auto_review_log`、`message_actions`、`pi_tools_defaults`、`paseo_hub`、`acp_workbench`、`annotations`、`github_panel`、`workspace_manager_projects`（已迁入 DSH-FS 的旧存储域继续保留以保障回滚）。
- **DSH credentials**：`bark-notify/device`、`paseo-hub/{daemon,api}`。
- **会话日志与浏览器存储**：`pi-tools` 工具选择保存在会话日志；浏览器 `localStorage` 保存前端 UI 偏好（`ai-mascot` 偏好、`session-groups` 折叠状态、`github-panel` 会话隐藏提及、`pi-tools` 视图模式、`paseo-hub` 分页大小、`acp-workbench` 轨迹/回复折叠状态），并在无 Host 存储域时作为 `prompt-shortcut` 的本地回退。

## 在线文档

[在线文档站](https://seefs001.github.io/dsh-plugins/) 使用 Fumadocs 构建并部署到 GitHub Pages：

```bash
pnpm run docs:dev        # 本地预览（http://localhost:3000）
pnpm run docs:typecheck  # MDX 与 TypeScript 检查
pnpm run docs:build      # 静态导出到 apps/docs/out
```

## 本地开发

浏览器端完整可读源码统一位于 `packages/<name>/src/client.js`（以及按需懒分包 `src/client.page.js`）。仓库中的运行产物（`lib/client*.js`，`pi-tools` 为 `client.js`）由 `scripts/build-clients.mjs` 调用 `esbuild` 确定性压缩生成，并由 CI（`.github/workflows/ci.yml`）逐字节核对与源码一致：

```bash
pnpm install
pnpm run build:clients        # 从 src/client*.js 重新生成压缩后的客户端产物
pnpm run build:clients:check  # 校验已提交的压缩产物与 src/client*.js 完全一致
pnpm run check                # build:clients:check + oxlint + 清单与文档校验 + node:test
```

目录结构、专用构建步骤与 lint 规范见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 许可证

插件源码采用 [MIT](LICENSE) 许可证。`dsh-ai-mascot` 引用的角色素材另有非商业条款，见[素材与署名说明](packages/ai-mascot/README.md#artwork-and-rights)。
