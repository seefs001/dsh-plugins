# dsh-auto-review-model

为实验性 Auto review（`purpose: "auto-review"`）提供只读规则预审、审查提示词覆写、会话实时审查日志，并支持在需要时覆写审查模型与推理强度。依赖 `@deepseek-ai/dsh-experimental-auto-review` 和 `@deepseek-ai/dsh-storage-domain`。

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/auto-review-model"
```

本地开发：

```bash
dsh plugin --profile web add "link:$PWD/packages/auto-review-model"
```

## 用法

### 模型与提示词

在 **设置 → 自动审查模型** 中配置：

- **审查模型与推理强度**：
  - **DSH 0.4+（检测到宿主内置辅助模型槽位）**：默认展示只读的 **跟随宿主自动审查模型** 状态（同步显示宿主在 **插件 → 自动审查** 或 **设置 → 模型 → 辅助模型** 中生效的目标），并将手动模型覆写表单折叠在 **高级：手动覆写审查模型** 下，避免与宿主配置重复平铺。如已设置覆写，可随时点击 **恢复跟随宿主** 清空；建议仅在宿主或插件中任选一处指定专用模型。
  - **原版 DSH 0.3 / 未启用宿主辅助模型槽位**：直接展开模型与推理强度选择表单，可选专用模型或保持 **跟随会话**。若所选 provider 不可用，自动回退到会话模型并记录警告。
- **审查提示词**：
  - `default`（内置）：保留 Auto review 原生策略。
  - `append`（追加规则）：接在内置策略末尾，保留原有风险分级与 JSON 输出要求。
  - `replace`（替换）：整段替换内置策略，插件会在末尾自动追加 JSON 输出格式要求。

### 规则预审与 DSH-FS / 技能白名单

工作区及白名单只读根内的只读调用（`read`、`read_image`、`grep`、`glob`、Pi 的 `find` / `ls`、`cordis_inspect` 运行时查询）在内置策略中属于低风险：

- `off`（关闭）：所有调用都交给审查模型。
- `shadow`（仅记录，默认）：仍由审查模型判定，日志标出规则可放行的调用，并提示两者不一致的情况。
- `enforce`（直接放行）：命中的调用跳过审查模型直接执行。除 `<cwd>` 外，还对规范化绝对路径放行 `~/.dsh/fs/`、`~/.dsh/ro/`、`~/.dsh/run/`、`~/.dsh/skills/`、`~/.agents/skills/`、`~/.agents/docs/`，以及 worktree 下对应主仓的 `<mainRepoRoot>/.dsh/` 与 `<mainRepoRoot>/.agents/skills/`（不含凭据路径）。以 `~` 开头或白名单外的路径照常送审。

规则只放行不拒绝，放行后仍走 DSH 原生审批，且技能目录绝不注册为可写根。

### 会话审查日志

处于 Auto 模式时，输入框左侧会显示审查标签与本会话计数。点击打开实时日志面板（SSE 推送），可展开参数、判定理由与审查 token 用量，在 DSH 最终处理与审查结论不同时标出最终结果（如拒绝后转为询问），点击跳到对话中对应的工具调用（支持 `run_code` PTC 父调用）、跳转设置页或清空当前会话日志。

## 存储与只读投影

- **权威存储**：设置保存在 `cordis.patch.yml`；审查日志存在本机 Host 的 `auto_review_log` storage domain，每会话最多保留最近 200 条、全局最多保留 300 个会话。
- **DSH-FS 单向只读投影**：Host 单向导出 `~/.dsh/ro/config/auto-review/prompt.md`、`~/.dsh/ro/config/auto-review/rules.yaml` 与 `~/.dsh/ro/logs/auto-review/<sessionId>.jsonl`。绝不开放写入，也绝不从磁盘反向加载策略。

完整说明见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/auto-review-model)。
