# dsh-paseo-hub

将 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）Host 作为 daemon 接入 [Paseo Hub](https://github.com/getpaseo/hub)，在本地把 Hub 触发的任务跑成原生 DSH 会话；同时提供 `~/.dsh/fs/paseo/` 本地 GitOps 工作副本与审批门控的 `paseo_sync` 工具。

| 项目 | 说明 |
| --- | --- |
| 运行位置 | Host + Web |
| 前置依赖 | 支持 `dsh` provider 的 Paseo Hub、`@deepseek-ai/dsh-permission-presets`、`@deepseek-ai/dsh-storage-domain` |
| 数据保存 | Host `paseo_hub` storage domain（daemon/本机运行/活动日志）+ `~/.dsh/fs/paseo/`（可写本地 GitOps 草稿）+ `~/.dsh/ro/paseo/`（只读远端快照）+ DSH credentials（`paseo-hub/daemon`、`paseo-hub/api`） |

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
  target: { daemon: my-mac, cwd: /Users/me/project }
  agent:
    provider: dsh
    model: messages/claude-opus-5-5   # 可选：<DSH provider>/<模型>
    thinkingOptionId: high            # 可选：推理强度
    mode: workspace-write             # 可选：映射 DSH 权限预设
  prompt: 修复失败的测试并开 PR。
```

新版 Hub 的表单会在 daemon 提供权限模式时要求选择；YAML 可以省略 `mode`，此时插件使用映射后的默认权限预设。无人值守任务建议显式指定。

要在 Hub 的工作目录下拉框中显示项目，在该插件的 Host 配置中设置 `sharedProjectPaths`，例如 `sharedProjectPaths: ["/Users/me/project"]`。默认不公开任何目录，仍可手填绝对路径。这只是目录建议，不限制运行可使用的路径；开启 `listWorkspaces` 也不会把侧栏目录分享给 Hub。

## 面板、DSH-FS GitOps 与 Agent 工具

侧栏 **Paseo Hub** 包含 5 个标签页：**概览**、**运行**、**活动**、**Hub API**（触发器 YAML 校验与安装、手动触发、组织资源查询、旧版配置 bundle 与 `toolWrites` 开关）和**设置**。

- **DSH-FS 两段式工作流**：
  - 可写草稿 `~/.dsh/fs/paseo/`：包含只读受护 `_SCHEMA.md`、`triggers/<name>.yaml`（顶部保留 `# revisionId: <uuid>` 乐观锁头）与 `projects/<slug>/.paseo/...`（旧版配置包，1–100 文件）。本地编辑不直接影响远端。
  - 只读快照 `~/.dsh/ro/paseo/`：`status.json`（远端状态与资源清单）和 `runs/<runId>/journal.jsonl`（拉取的运行日志），永不注册可写根。
- **`paseo_sync`（保留在 `codemode` 默认可用）**：收敛全部 7 类动作：`status`、`check`、`pull`（`trigger | triggers | bundle | journal | all`）、`validate`（按本地 `path` 校验）、`apply`（按本地 `path` 安装，支持 `expectedRevisionId`）、`dispatch`（支持 `deliveryKey` 与 `expectedVersionId`）与 `rotate-webhook-secret`。其中 **`apply` 与 `rotate-webhook-secret` 除须开启 `toolWrites` 外，还强制经过 `tools/pre-execute` 审批卡人工确认**。
- **Phase 4 软退役工具**：旧版 `paseo_hub`（只读查询与内联校验）与 `paseo_hub_write`（内联写操作，同样受 `toolWrites` 与审批卡门控）仍保留注册作回退，在 `dsh-pi-tools` 中已移入 `optInTools` + `codemodeTools`（默认关闭，可按需勾选回退）。

## 说明

- Hub 的 `reply`、`finish_execution` MCP 工具及环境变量（`PASEO_*`、`GH_TOKEN`）仅挂载到对应 Hub 会话；所用预设需支持会话级 MCP 工具（如 `standard` 或 `pi`）。
- 无人值守自动拒绝（`autoDenyUnattended`，默认开启）：Hub 会话及其子代理会话触发 `approval/request` 时直接返回 `rejected`，触发 `user-questions/request` 时自动回答（审批型问题选拒绝项，其余问题附带“无人值守，按安全默认继续”的说明），并在活动中记录 `run.auto-denied`。
- 审批与提问信号：关闭 `autoDenyUnattended` 后，Hub 会话（含子代理）触发上述请求时，插件会向 Hub 上报 `permission_requested` / `attention_required` 与 `permission_resolved`，并在快照中同步 `requiresAttention`。
- 自定义会话链接：在插件配置中设置 `sessionUrlTemplate`（例如 `https://dsh.example.com/#/session/{agentId}`）后，插件会在 `server_info.features` 中通告给 Hub，Hub 打开会话页将直接跳转到 DSH Web 而非 `paseo://`。
- 工作区标签：`workspace.label.assignment.set.request` 会持久化到本机运行记录并在快照中返回。
- Hub 续聊支持 `queue`、`steer` 与 `interrupt`：当目标会话处于未加载、空闲或已归档状态时会自动恢复并唤醒启动新轮次；运行中会话收到 `steer` 会在最近步骤边界注入，收到 `interrupt` 会先取消当前轮次再排队启动新轮次。
- worktree 支持 `branch-off` 模式（需启用 worktree 服务）；一台 Host 同一时间接入一个 Hub。凭据严格存于 DSH credentials（`paseo-hub/daemon`、`paseo-hub/api`），绝不写入磁盘视图。

详见[在线文档](https://seefs001.github.io/dsh-plugins/docs/plugins/paseo-hub)。
