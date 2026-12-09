# dsh-paseo-hub

将 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）Host 作为 daemon 接入 [Paseo Hub](https://github.com/getpaseo/hub)，在本地把 Hub 触发的任务跑成原生 DSH 会话；同时提供 `~/.dsh/fs/paseo/` 本地 GitOps 工作副本与审批门控的 `paseo_sync` 工具。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | 支持 `dsh` provider 的 Paseo Hub、`@deepseek-ai/dsh-permission-presets`、`@deepseek-ai/dsh-storage-domain` |
| 数据保存 | Host `paseo_hub` storage domain（daemon/本机运行/活动日志，不含明文密钥）+ `~/.dsh/fs/paseo/`（可写本地 GitOps 草稿）+ `~/.dsh/ro/paseo/`（只读远端快照）+ DSH credentials（`paseo-hub/daemon`、`paseo-hub/api`、`paseo-hub/run-secrets`） |

## 安装

```bash
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/paseo-hub"
```

本地开发链接：

```bash
dsh plugin --profile web add "link:$PWD/packages/paseo-hub"
```

## 快速开始

1. 在左侧栏打开 **Paseo Hub**，填入 Hub origin（如 `https://hub.example.com`），点击**登录**并在浏览器批准授权码；无浏览器时可用含 `daemons:enroll` 权限的组织 API Key 一次性注册。
2. 在 Hub 触发器中把 `provider` 设为 `dsh`，建议显式指定对应的 DSH 权限预设作为 `mode`：

```yaml
run:
  target: { daemon: my-mac, cwd: /workspace/project }
  agent:
    provider: dsh
    model: messages/claude-opus-5-5   # 可选：<DSH provider>/<模型>
    thinkingOptionId: high            # 可选：推理强度
    mode: workspace-write             # 可选：映射 DSH 权限预设
  prompt: 修复失败的测试并开 PR。
```

新版 Hub 的表单会在 daemon 提供权限模式时要求选择；YAML 可以省略 `mode`，此时插件使用映射后的默认权限预设。无人值守任务建议显式指定。

要在 Hub 的工作目录下拉框中显示项目，在该插件的 Host 配置中设置 `sharedProjectPaths`，例如 `sharedProjectPaths: ["/workspace/project"]`。默认不公开任何目录，仍可手填绝对路径。这只是目录建议，不限制运行可使用的路径；开启 `listWorkspaces` 也不会把侧栏目录分享给 Hub。

## 面板、DSH-FS GitOps 与 Agent 工具

侧栏 **Paseo Hub** 包含 5 个标签页：**概览**、**运行**、**活动**、**Hub API**（触发器 YAML 校验与安装、手动触发、组织资源查询、旧版配置 bundle 与 `toolWrites` 开关）和**设置**。

- **DSH-FS 两段式工作流**：
  - 可写草稿 `~/.dsh/fs/paseo/`：包含只读受护 `_SCHEMA.md`、`triggers/<name>.yaml`（顶部保留 `# revisionId: <uuid>` 乐观锁头，自动对冲突或超长名称附带短哈希后缀）与 `projects/<slug>/.paseo/...`（旧版配置包，1–100 文件，单文件不超过 1 MB，整包不超过 5 MB）。本地编辑不直接影响远端。
  - 只读快照 `~/.dsh/ro/paseo/`：
    - `status.json`：远端状态与资源清单（切换 Hub origin 或清除凭据时自动清理）。
    - `trigger-schema.json`：从 `${origin}/api/trigger-schema.json` 拉取的触发器 JSON Schema。
    - `runs/<runId>/journal.jsonl` 与 `runs/<runId>/meta.json`：拉取的运行日志及状态摘要（含 `triggerRunId`、`configuredTriggerName`、`status`、`state`、`unconfirmedOutputs`、`waitingForAttention`、`attentionDetail`）。
    - 永不注册可写根。
- **`paseo_sync`（保留在 `codemode` 默认可用）**：收敛全部 7 类动作，且工具返回文本自动裁剪至 24 KiB 以内（超出时附截断标记与本地文件路径提示）：
  - `status` / `check`：刷新远端状态到 `~/.dsh/ro/paseo/status.json`。
  - `pull`：`target` 支持 `trigger | triggers | bundle | journal | schema | all`（`triggers` / `all` 走 `includeYaml=true&limit=100` 全分页拉取，避免 N+1 请求）。
  - `validate`：支持传 `path` 或 `trigger` / `projectSlug` 校验本地文件或 `.paseo/` 目录。
  - `apply`：支持传 `path` 或 `trigger` / `projectSlug`，以及可选 `expectedRevisionId`（默认读取 YAML 顶部 `# revisionId` 头）；远端安装后仅在本地正文未变动时回写新 `# revisionId`。**须开启 `toolWrites: true` 且强制经过 `tools/pre-execute` 审批卡人工确认**。
  - `dispatch`：手动触发 `manual.run` 触发器；`projectSlug` 可选（默认 `default`），`deliveryKey` 可选（省略时自动生成 `dsh-<uuid>`），`input` 支持纯文本或结构化 JSON `inputs`（含 `run.targets` 选择），支持 `expectedVersionId`。**须开启 `toolWrites: true`**。
  - `rotate-webhook-secret`：接受 `{ triggerId }` 或 `{ trigger }`，返回新的 `{ path, secret }`。**须开启 `toolWrites: true` 且强制经过 `tools/pre-execute` 审批卡人工确认**。
- **远端组织 MCP 端点（`${origin}/api/mcp`）**：配置组织 API Key 后可在面板与状态接口看到 `${origin}/api/mcp` 地址。若在 Hub 触发的本地会话（及其子代理）中通过 MCP 递归调用远端触发器，Paseo Hub 通过 `x-paseo-mcp-depth` 请求头限制递归深度；插件会在运行环境变量中透传 Hub 下发的 `PASEO_MCP_DEPTH` 给主会话与子代理 shell，便于脚本/MCP 客户端构造递归深度头。
- **Phase 4 软退役工具**：旧版 `paseo_hub`（只读查询、Schema 获取与内联校验）与 `paseo_hub_write`（内联写操作，同样受 `toolWrites` 与审批卡门控）仍保留注册作回退，在 `dsh-pi-tools` 中已移入 `optInTools` + `codemodeTools`（默认关闭，可按需勾选回退）。

## 说明

- Hub 的 `reply`、`finish_execution` MCP 工具及环境变量（`PASEO_*`、`PASEO_MCP_DEPTH`、`GH_TOKEN`）仅挂载到对应 Hub 会话，且预批准的 `mcp__hub__*` 工具与运行环境变量均沿 `parentSession` 链自动继承给子代理；所用预设需支持会话级 MCP 工具（如 `standard` 或 `pi`）。
- 运行时敏感信息（Hub MCP 请求头与运行 `env` 值）仅存于加密 DSH credentials（`paseo-hub/run-secrets`）与进程内存，不落盘到 `paseo_hub` storage domain；运行归档、移除或淘汰时自动清除对应密钥项。
- 无人值守自动拒绝（`autoDenyUnattended`，默认开启）：Hub 会话及其子代理会话触发 `approval/request` 时直接返回 `rejected`，触发 `user-questions/request` 时自动回答（审批型问题选拒绝项，其余问题附带“无人值守，按安全默认继续”的说明），并在活动中记录 `run.auto-denied`。
- 审批与提问信号：关闭 `autoDenyUnattended` 后，Hub 会话（含子代理）触发上述请求时，插件会向 Hub 上报符合协议规范的 `permission_requested` / `attention_required` 与 `permission_resolved`，并在 WebSocket 断线重连后保留待处理审批状态与 `requiresAttention` 快照字段。
- 自定义会话链接：在插件配置中设置 `sessionUrlTemplate`（例如 `https://dsh.example.com/#/session/{agentId}`）后，插件会在 `server_info.features` 中通告给 Hub，Hub 打开会话页将直接跳转到 DSH Web 而非 `paseo://`。
- 工作区标签：`workspace.label.assignment.set.request` 会持久化到本机运行记录并在快照中返回。
- Hub 续聊支持 `queue`、`steer` 与 `interrupt`（含 `messageId` 去重）：当目标会话处于未加载、空闲或已归档状态时会自动恢复并确保挂载 Hub MCP 工具后启动新轮次；运行中或存在活跃子代理的会话收到 `interrupt` / `cancel` 时会同时中止子代理工作。
- 附件读取上限为 25 MiB，并采用打开句柄后有界分块读取。
- worktree 支持 `branch-off`、`checkout-branch` 与 `checkout-pr` 模式（需启用 worktree 服务）；一台 Host 同一时间接入一个 Hub。凭据严格存于 DSH credentials（`paseo-hub/daemon`、`paseo-hub/api`、`paseo-hub/run-secrets`），绝不写入磁盘视图。

详见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/paseo-hub)。
