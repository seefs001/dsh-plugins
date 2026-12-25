# dsh-pi-tools（`pi` 预设）

为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）新增独立的 `pi` Agent 预设：把 Pi 编程工具、系统提示词、MoeJS `codemode` 沙箱与 DSH-FS v2 运行时接入 DSH 的会话、权限、沙箱、模型路由与 MCP 体系中，不影响默认预设和其他会话。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | 运行环境中可用的 `rg` 与 `fd`（可通过 `rgCommand` / `fdCommand` 指定路径） |
| 数据保存 | 会话工具选择写入会话日志（`plugin:dsh-pi-tools/selection`）；预设默认差异存于 Host `pi_tools_defaults` 域并单向导出至 `~/.dsh/ro/config/pi-tools-defaults.json`；会话临时区位于 `~/.dsh/run/<sessionId>/scratch/`，技能视图位于 `~/.dsh/run/<sessionId>/view/skills/` |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/pi-tools"
```

包内已附带 macOS、Linux、Windows 的 x64 与 arm64 `moejs` runner，安装时无需 Go 环境。

本地修改 runner 或升级 Pi 后运行 `pnpm --filter dsh-pi-tools build:runner`（需 Go 1.25+），打包前运行 `pnpm --filter dsh-pi-tools build:runner:all` 更新六平台产物。开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/pi-tools"
```

安装后在「新建会话」选择 **`pi`** 预设即可使用。

## 核心能力

### 1. Pi 编程工具与 MoeJS codemode

- **文件与命令**：`read`、`bash`、`edit`、`write`、`ls`、`find`、`grep` 通过 DSH 的 `ctx.fs`、`ctx.subprocess` 与 `ctx.sandbox` 执行。原生 Pi 直接调用和 `codemode` 子调用在权限检查前识别 `cmd`、`file_path`、`old_string` / `new_string` 等常见别名，标准字段优先。缺少必填项时提示参数名和调用格式。
- **认证时间**：`bash` 向子进程提供会话标识 `GH_CALLER_SESSION`。有超时时，另提供绝对截止时间 `DSH_BASH_DEADLINE_MS`（Unix 毫秒），供本机 SSH 包装器显示倒计时。SSH、Git 可能需要人工确认时，工具说明建议预留至少 60 秒；不会改写显式超时或自动重试。
- **命令状态**：`bash` 在结构化结果与展示元数据中区分进程退出码 `exitCode` 与工具异常 `isError`。非零退出不代表工具调用异常，请检查退出码。预期非零的探测可指定 `expectedProbe: true`，重试可用 `retryOf` 指向原调用 ID。
- **命令回显**：借鉴 [Oppi](https://github.com/huggingface/oppi) 的输出处理。每次 `bash` 使用独立 shell，直接调用不设默认超时，原生 Pi `codemode` 默认 120 秒。直接调用折叠回车刷新的进度，超过 12,000 字符时保留开头约 1/3 和结尾约 2/3。非零退出超过 4,000 字符时优先显示错误片段，找不到错误行时保留首尾。截断时附完整日志路径，保存失败时保留 Pi 原回包。`codemode` 脚本仍拿到 Pi 的结构化输出，不受回显预算影响。
- **`codemode`**：常驻 Go 子进程，每次脚本新建独立的 MoeJS runtime，支持 `Promise.allSettled`、`store` / `load`、`api(...)`、`ALL_TOOLS`、`searchTools`、`describeTool`、`describeNamespace`、命名空间链式调用（`tools.mcp.<server>.<tool>()`）与成员名大小写/标点容错。`store()` 只在脚本成功时提交，`load()` 缺键返回 `undefined`。原生 Pi 和 ACP 的写入随 DSH 会话记录恢复。沿用 Pi 的限制：每个值序列化为 JSON 后最多 262,144 个字符，所有键名和序列化值合计最多 1,048,576 个字符（按 JavaScript 字符串长度计算）。超限抛出 `RangeError`，不会淘汰其他键。`store(key, undefined)` 删除指定键。较大的中间数据可写入 `~/.dsh/run/<sessionId>/scratch/<key>.json`。脚本无 Node、文件系统或网络直连权限，所有工具调用走当前步的 DSH 权限与沙箱管线。并发上限沿用 `PI_CODEMODE_MAX_WORKERS`（默认 `2`），与单脚本内的 `maxParallel` 独立。
- **回传预算**：默认整批文本保留约 8,000 字符；单项超出时保留首尾，多项超出时按项分配预算（短项完整保留、长项各保首尾，不丢中间项），完整输出写入文件供 `read` 分段查看，图片照常返回。可在脚本首行写 `// @options: {"max_output_tokens": 4000}` 调整单次预算。
- **查找后读取**：`find` 返回的路径相对于搜索目录。例如在 `packages/pi-tools` 下找到 `lib/index.js` 后，传给 `read` 的路径是 `packages/pi-tools/lib/index.js`。遇到 `ENOENT` 时，`read` 可提示本会话查找过的匹配路径或已确认存在的候选入口 `lib/index.js`，仍返回原错误，不自动读取其他文件。
- **重复读取拦截**：会话内按内容哈希追踪未改动文件的重复 `read` 与已注入的 `agent-instructions`，确认原内容仍在当前上下文（未被压缩或裁剪）且为直接调用时，改返回精简去重回执避免重复灌入上下文，并在 `edit` / `write` 后失效；`codemode` 子调用与短片段保留全文并附提示。
- **文件回执**：读图时标明路径。`write` 返回保存后的行数和 UTF-8 字节数。`edit` 返回替换次数和最多 3,000 字符的差异；若 DSH-FS 规范化了内容，则提示重新读取，不展示写入前的差异摘要。
- **容错编辑与多模式**：`edit` 内置四级锚点匹配（精确 → Unicode 与行尾空白归一 → 缩进/空白容错并按缩进差自动重排替换文本 → 标识符守卫的高置信度行级模糊匹配）、独立 `…` 块省略匹配与失配时的最接近块差异诊断；除默认 JSON `replace` 模式外，支持可选 `sloppy` 原始文本多文件原子编辑（`@@:open` / `@@:find` / `@@:rep` / `@@:repn` / `@@:before` / `@@:after`）以及按模型子串路由（`editModelVariants`）。
- **智能读取与路径规则**：`read` 支持路径内联选择器（`file:10-50`、`file:tail=80`/`file:-80`、`file:conflicts`、`data.json?$.key`）与目录直读兜底（自动列出目录项而非报 `EISDIR`）；当 `read`/`edit`/`write` 触及嵌套子目录或命中 `pathRules` 时，每会话一次自动注入最近子目录的 `AGENTS.md`/`CLAUDE.md` 与对应规则。
- **Shell 意图拦截**：可选开启（`bashInterceptor: true`，默认关闭）。开启后 `bash` 在直连（非管道 stdin、非重定向）场景下拦截 `cat`/`head`/`tail`/`sed -i`/常规 `grep`/`find`，引导改走对应结构化工具（保留 `rg -q`/`rg -l`/`rg -m`、`ast-grep` 与管道流水线）。
- **`/context` 上下文构成透视**：支持在会话中输入 `/context` 打开上下文分析弹窗，展示模型窗口占用、缓存命中率、分类 Token 分布、按工具汇总输出、最大单次工具输出与系统提示词分段，支持一键复制 Markdown。
- **编辑差异与实时轨迹**：成功的 `edit` 在直接调用和 `codemode` 子步骤中均可展开「编辑差异」查看增删行；`codemode` 子步骤默认折叠，折叠时显示执行进度和失败步数。
- **`tool_search` 与延迟插件工具**：预设默认启用 `globalExposure: codemode`，除 `globalTools` 中的高频全局工具外，其余自动发现的插件工具与 `codemodeTools` 默认不放入顶层工具声明，而是在运行时按各工具 `description` 自动生成一行发现索引（MCP 服务器按命名空间列出摘要），通过 `api(...)` 或 `tool_search` 按需查签名并在 `codemode` 内调用，不改写顶层工具声明以保持前缀缓存稳定；参数名不符合模型声明规范的直曝工具也会自动降级到 `codemode`。
- **Skill 正文提醒**：请求前自动追踪哪些 Skill 的完整指令仍保留在上下文中，避免重复加载。
- **请求适配**：在兼容路由上为 `codemode` 恢复 `constrainedSampling`；在孤立 `SyntaxError` / `ReferenceError` 中附带 `String.raw` 等转义指引；遇到 `anthropic-messages` 中继将纯工具结果轮次误报为 `assistant message prefill`（HTTP 400）时，自动改写该次请求的文本块并重试一次，不重跑工具。

### 2. DSH-FS v2 运行时、写前校验与只读防线

- **跨插件总线与共享失效流**：根级入口（`presentationOnly: true`）通过进程级 `Symbol.for('dsh-plugins.dsh-fs.bus.v1')` 聚合已挂载插件，防抖原子写出 `~/.dsh/ro/mounts.json`，并提供共享轻量 SSE `GET /dsh-fs/events` 推送 `{ mount, rev }` 失效通知。
- **按会话沙箱授权**：监听会话生命周期，通过 `sandboxPolicy.registerWritableRoot` 仅逐子目录注册已挂载的可写域（`~/.dsh/fs/<mount>`、`~/.dsh/run/<sessionId>/scratch/` 及 worktree 下的 `<mainRepoRoot>/.dsh/shared/`），绝不注册 `~/.dsh/ro/` 与 `~/.dsh/run/<sessionId>/view/`。同时注册根级 `tools/pre-execute` 守卫拦截写入受护只读路径，并在 `workspace/session-archived` 时清理 `~/.dsh/run/<sessionId>/`。
- **同步写前校验**：在 `pi` 预设中同时包装 `write` 与 `edit`，拒绝写入 `~/.dsh/ro/`、`<run>/view/`、`_SCHEMA.md`、`*.error.json`、`*.conflict.md` 及校验失败内容；失败时不写盘并抛出带单行 `DSH_FS_ERROR <json>`（含 `allowed` 枚举）的 Error 以便 `codemode` 在 `try/catch` 内自修；通过时规范落盘、递增 `rev`（或将 `new-<slug>.md` 赋号落盘）并在结果末尾附加 `DSH_FS_COMMIT <json>`。
- **L0 静态路由与 Skills 只读视图**：通过 `ctx.systemPrompt.context`（`dsh-fs:index`，`order: 214`）注入字母序静态路由表（无动态时间戳或计数）；自动同步导出 `~/.dsh/run/<sessionId>/view/skills/index.json`（当前会话 `ctx.skills.list()` 清单与真实路径）与 `runtime/<name>.md`（仅导出无本地文件的运行时动态技能）。

### 3. 挂载的 DSH 能力与 Phase 4 软退役工具

`cordis.patch.yml` 在 `pi` 预设内独立挂载了 DSH 原生能力：

- **进度提示**：宿主提供 `@deepseek-ai/dsh-progress-updates` 时，沿用 Standard 预设的提示，在开始工作和关键节点简述进展，无需启用 Timeline。
- **计划与时间线**：独立 `planMode`（`exit_plan_mode`）；同时启用官方 `@deepseek-ai/dsh-timeline` 时透传 `timeline_*` 工具（默认关闭，按需勾选）。
- **子代理与技能**：`subagent`、`list_subagent_models`、`send_message`、`list_agents`、`wait_agent`、`ask_user_question`、`skill`，以及默认关闭、按需勾选的 ACP 子代理工具。
- **后台任务、定时与目标**：`job_*`、`/goal`，以及默认关闭、按需勾选的 `create_goal` / `get_goal` / `update_goal`、`schedule_*`。
- **联网、展示与扩展**：`web_fetch`、`web_search`、由 `office` Skill 按需激活的 `document_*`，以及默认关闭、按需勾选的 `present`、`plugin_manager`、`plugin_market`、`cordis_inspect`。
- **全局与第三方插件工具自动发现**：除 `excludedGlobalTools` 屏蔽的宿主同类文件/搜索/终端工具（`read`、`read_image`、`write`、`edit`、`apply_patch`、`str_replace_editor`、`grep`、`glob`、`bash`、`pwsh`）外，自动发现并挂载注册在根 `ctx.tools` 上的全部官方可选工具和第三方插件工具。高频全局工具（`grok_search`、`openai_search`、`spawn_agent`、`interrupt_agent`、`session_*`、`enter_worktree` / `exit_worktree`）留在 `globalTools`；其余默认进入 `codemode`（含 `message_actions`、`paseo_sync`、`github_fetch`）。
- **Phase 4 软退役工具**：已迁入 DSH-FS 的 10 个 CRUD/查询工具（`board_read`、`board_write`、`roles`、`session_groups`、`model_favorites`、`cheat_sheet`、`paseo_hub`、`paseo_hub_write`、`list_providers`、`read_agent_result`）已同时放入 `optInTools` 与 `codemodeTools`，默认关闭以精简工具集；如需回退可在会话 **Tools** 选择器勾选并在 `codemode` 内调用。
- **上下文压缩**：内置 `compaction-basic`（可通过 `DSH_PI_SUMMARY_PROVIDER` / `DSH_PI_SUMMARY_MODEL` 指定摘要模型）。

`pi` 预设默认关闭 `cua_run_code`，模型不会收到宿主的桌面操作说明。需要操作桌面时，先在「插件 → 内置插件配置」中开启 Computer Use，再在会话的 **Tools** 选择器中勾选 `cua_run_code`。桌面程序在宿主的 TypeScript 环境执行，不在 MoeJS `codemode` 中执行；应用授权仍由宿主管理。

### 4. 会话工具选择器与 MCP

在空白 `pi` 会话中点击 **工具** 打开选择器。第一轮开始后，当前对话的工具选择会锁定。

- **精简视图** 可按组开关。切换到 **逐个设置** 可按名称搜索，筛选后的全选和清空只作用于当前匹配项。
- 默认模式下，**工具搜索** 只能查找 MCP 工具。若选择了 MCP 工具但未启用 **运行脚本**，请点击提示中的 **启用运行脚本** 或取消选择这些工具，再保存。
- **更多工具操作** 中的 **设为默认** 会将与预设默认值的差异保存到 `pi_tools_defaults`（同时单向只读导出到 `~/.dsh/ro/config/pi-tools-defaults.json`），对之后新建的 `pi` 会话生效。
- **更多工具操作** 中的 **刷新 MCP** 重启已桥接的 MCP 服务器并重新拉取工具目录。默认 `mcpServers: ['*']`、`mcpExposure: codemode`，自动接入所有全局 DSH MCP 命名空间（包括 `dsh-pi-mcp` 同步的服务）。

## 配置项

`cordis.patch.yml` 中 `dsh-pi-tools` 支持：`tools`、`codemode`、`toolSearch`、`scopedTools`、`excludedGlobalTools`、`globalTools`（保留为顶层直调的全局工具）、`globalExposure`（自动发现全局工具默认暴露方式，`direct` 或 `codemode`）、`codemodeTools`、`optInTools`、`mcpServers`、`mcpExposure`、`editMode`（`replace` 或 `sloppy`，默认 `replace`，可由环境变量 `PI_EDIT_VARIANT` 覆盖）、`editModelVariants`（按模型名最长子串覆写编辑模式）、`editFuzzyMatch`（默认 `true`）、`editFuzzyThreshold`（默认 `0.95`）、`bashInterceptor`（默认 `false`）、`autoPathInstructions`（默认 `true`）、`pathRules`（按 glob 触发的会话级一次性规则列表）、`maxParallel`（默认 `10`）、`rgCommand`、`fdCommand`；前端展示、DSH-FS 根级运行时与 `/pi-tools/options` 路由通过 `presentationOnly: true` 挂载。

更多说明见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/pi-tools)。
