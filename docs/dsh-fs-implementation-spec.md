# `dsh-plugins` 文件系统化架构与实现规范（DSH-FS v2）

> **目标仓库**：`seefs001/dsh-plugins`（基线：`main` 分支 `8b62ece`，2026-12-08，39 个独立插件包 / 29 个含后端逻辑 + 10 个纯前端 / 16 个 Host `storageDomain` / 25 个宿主注册插件工具 + 3 个纯 MCP `dsh_agents` 工具）  
> **运行环境**：Node `^24.22.3 || >=26.13.1` · `pnpm@10.34.9` · DSH `>=0.2.3-alpha.4`（Cordis 插件框架）  
> **文档定位**：可直接交付编码 Agent 执行的架构规范与分阶段改造指南。  
> **版本说明（v2 相对 v1 的核心修订）**：
> 1. **物理分离可写根与只读投影根**：拆分为 `~/.dsh/fs/`（仅可写数据，注册至沙箱白名单）与 `~/.dsh/ro/` + `~/.dsh/run/<sid>/view/`（宿主单向只读导出，绝不进可写白名单、绝不反向重载），彻底解决 POSIX `0444` 可被 `rename`/`chmod` 绕过、`bark-notify` 改 `serverUrl` 窃密、`acp/providers/*.yaml` 改命令提权、以及 `serviceTiers`/`pi-tools-defaults` 越权问题。
> 2. **修正跨插件总线与沙箱授权**：放弃在 `preset-pi` 内 `ctx.provide('dshFs')`（会触发宿主 `mountPreset()` 泄漏检查崩溃），改用仓库已验证的进程级 `globalThis[Symbol.for('dsh-plugins.dsh-fs.bus.v1')]` 总线（同时兼容 `dsh/require-declared-inject`）；补齐默认 `workspace-write` 沙箱下的 `sandboxPolicy.registerWritableRoot` 会话生命周期管理与 `auto-review-model` 只读根快速放行。
> 3. **对齐 `pi-tools` / `codemode` 真实错误契约**：不修改 Pi 原生 `write` 工具 Schema（不加 `append`），不给 `write`/`edit` 加 `outputSchema`（避免 `moe-execute.js` 吞掉 `throw` 破坏 `try/catch`）；双包装 `operations.write.writeFile` 与 `operations.edit.writeFile`，校验拒绝以确定性单行 JSON 文本信封 + `structuredContent` 同步返回，保留 `try/catch` 自修契约。
> 4. **单文件单属主并削减低收益范围**：拆散四合一 `prefs/models.yaml` 与跨包共享 `prefs/ui.json`；保留 profile 级 Cordis 配置（`title-model`、`service-tier`、`model-reference`、`auto-review-model`、`bark-notify`、`acp-workbench` 提供方）在 `configEditor`/`storageDomain` 中作为权威源，仅按需单向导出只读视图；裁掉无收益项（`mobile-boost` 无偏好、`diagram-preview` 后端新建、`<run>/tools/*.d.ts`）。
> 5. **修复 Tier 1 业务契约与竞态**：`memorial` 迁至全局域 `~/.dsh/fs/memorials/`（兼容跨项目奏折箱与 `workspacePath: null`）；`annotations` 改用不可变轮次批次快照解决读前清空竞态；`task-board` 对齐 `a3d5ddc`（含 `assets` 附件、真实 4 类阶段、不可变 `uid`、项目级阶段/标签与 `mentionedTasks`）；`canvas` 修复 `.meta` 路径碰撞、无 SSE 编译与 `.gitignore`；`roles`/`prompt-shortcut` 补全字段并尊重同步 `systemPrompt.section` 约束；补齐无 SSE 插件的 Web UI 实时刷新机制。

---

## 1. 设计目标与核心边界

当前 `seefs001/dsh-plugins` 的 29 个含后端插件维护了 16 个 Host `storageDomain`（5 个 `per-record`、11 个默认布局）、若干 profile 级 `configEditor` 条目，以及 25 个宿主注册插件工具（另含 3 个仅在 `dsh_agents` MCP 暴露的控制工具，仅 `task-board` 的 `board_write` 就含 25 个 action 与 50 个顶层参数）。仓库同时通过 `packages/pi-tools` 提供 MoeJS `codemode` 与 `globalExposure: codemode`，并通过 `packages/acp-workbench` 接入外部 ACP CLI。

本规范采用**「可写业务资产文件化，宿主策略单向只读投影，高副作用与阻塞交互保持极少原子 Tool」**架构：

1. **统一可写文件树替代重型 CRUD 工具**：将文档型与树状业务状态（`task-board`、`memorial`、`roles`、`prompt-shortcut`、`canvas`、轻量全局偏好、Paseo 本地工作副本）落盘到显式可写目录，供 `pi-tools`（含 `codemode`）与外部 ACP CLI 直接使用原生 `read` / `edit` / `write` / `ls` / `find` / `grep`。
2. **宿主权威配置与敏感策略永不双向同步**：凡影响权限审批、模型计费档位、凭证目标 URL、子进程执行命令或系统级提示词的配置，均保留在 `configEditor` / `storageDomain` / `credentials` 中作为唯一权威源；磁盘上只提供**单向只读投影**，不反向加载。
3. **保留不可约简的控制与外部网关 Tool**：子代理调度、人机交互、外部搜索与生图、远端 GitOps 同步、沙箱目录提权、Git 分支切换与按需生成保留显式工具，不用文件轮询模拟 RPC。
4. **双端渐进兼容（不改 Go `moejs` 二进制，不引入 FUSE）**：持久化与运行态视图均使用真实磁盘文件；诚实区分原生 DSH（支持 `sandboxPolicy.registerWritableRoot` 与同步写前校验）与外部 ACP CLI（按引擎能力决定 `additionalDirectories` 与异步 `fs.watch` 校验回退）的行为差异。
5. **单插件独立可装与可控 Web UI 同步**：禁止任何跨包导入或兄弟包依赖；保持既有 HTTP `/state`、`/op` 契约，并为当前无 SSE 的核心插件定义符合 Oxlint 约束的轻量实时刷新方案。

---

## 2. 不可违背的仓库约束与安全红线

实现前必须先阅读仓库根目录 `AGENTS.md`、`packages/AGENTS.md`、`CONTRIBUTING.md`（涉及 ACP 还需读 `packages/acp-workbench/AGENTS.md`），并遵守以下硬约束。

### 2.1 工程与 CI 约束

| 约束项 | 具体要求 | 来源与核验点 |
| --- | --- | --- |
| **禁止跨包依赖与导入** | 每个插件可经 `github:seefs001/dsh-plugins#main&path:/packages/<name>` 独立安装。禁止在 `package.json` 依赖或源码 `import`/`require` 任何兄弟 `dsh-*` 包。共享协议代码内聚在各包轻量零依赖 `lib/dsh-fs.js` 中，运行时通过进程级 `Symbol.for('dsh-plugins.dsh-fs.bus.v1')` 协作，单装任一插件均能工作。 | `scripts/validate.mjs` L69–86 / `pnpm run pack:dry` |
| **禁止在 `preset-pi` 内泄漏 Cordis 服务** | 宿主 `mountPreset()` 禁止预设插件向根作用域 `ctx.provide` 未隔离服务（否则抛 `Preset services require isolate realms` 导致 `preset-pi` 启动失败），而加 `isolate` 会使根级插件不可见。跨插件总线严禁在 `preset-pi` 内用 `ctx.provide` 实现。 | 宿主 `agent-preset-registry/src/mount.ts` L61–83, L204–216 |
| **Oxlint 严格零警告** | `pnpm run lint` 带 `--deny-warnings`。<br>• `dsh/no-comments`：禁普通注释（仅允许 shebang、文件前 5 行 license、单行 `// https://...`、单行 `// external: <reason>`）。<br>• `dsh/no-suppression-comments`：禁 `oxlint-disable`/`eslint-disable`/`@ts-ignore`/`@ts-nocheck`。<br>• `dsh/no-server-hot-sync-fs`：禁在服务端 `async` 函数中调用 12 个 `*Sync` 方法（不拦截 `fs.watch`）。<br>• `dsh/require-declared-inject`：禁止访问未在 `export const inject` 声明的 `ctx.<prop>`（可选访问用 `ctx.get?.('...')` 或 `ctx.inject(['...'], cb)`）。<br>• `dsh/safe-storage-domain-open`：保留旧域迁移读取时，每次 `storageDomain.open()` 必须在循环 + `already-open` `try/catch` 内。<br>• `dsh/safe-intervals`：服务端 `setInterval` 必须 `.unref?.()`。<br>• `dsh/no-new-always-on-observers`：客户端禁止在白名单外新增 `new EventSource(...)`（当前白名单：`acp-workbench`、`auto-review-model`、`canvas`）。 | `.oxlintrc.json` / `scripts/oxlint-plugin.mjs` |
| **校验脚本与文档规范** | `scripts/validate.mjs` 禁止在 `packages/<name>/` 内放置 `DESIGN.md`、`ARCHITECTURE.md`、`PASEO-PARITY.md`；要求 `engines.dsh === '>=0.2.3-alpha.4'`、`files`/`exports` 全部存在、客户端体积 <= 64 KiB（`acp-workbench` 360 KiB）；若改动白名单文件须与 `oxlint-plugin.mjs` 同步。 | `scripts/validate.mjs` L10–247 |
| **客户端产物与烟雾校验** | Host 代码 `lib/*.js` 无需构建；若改 `src/client*.js`，须运行 `node scripts/verify-changed.mjs --pkg <name>`（含构建、体积、lint、单测与 Node 烟雾验证）。包级特殊构建：`canvas`、`diagram-preview`、`memorial`、`message-actions`、`task-board` 需跑 `pnpm --filter dsh-<name> build`；通用跑 `pnpm run build:clients`。 | `CONTRIBUTING.md` / `packages/AGENTS.md` |
| **本地联调重启** | 本机 `web` profile 通过 `link:` 加载且关闭 HMR。改服务端、补丁或客户端产物后，必须经用户授权重启插件条目或 `dsh --profile web` 再刷新浏览器。 | 仓库根 `AGENTS.md` |

### 2.2 安全与权限红线（构造即安全，不靠 `0444` 兜底）

1. **凭证绝不入文件树**：`.credentials.yaml`、`.env`、`bark-notify/device`、`paseo-hub/daemon`、`paseo-hub/api` 永远留在 DSH credentials 存储，绝不投影到任何磁盘视图；写审计日志前必须经 `redactSecret` 脱敏。
2. **明确 POSIX `0444` 不是安全边界**：宿主 `LocalFileSystem.writeText` 采用临时文件 + `chmod` + 原子 `fs.rename()`（父目录可写时静默覆盖 `0444` 文件），且同 UID 下的 `bash` 与外部 ACP CLI 可 `chmod u+w` 或 `rm -f` 重建文件。因此，只读安全防线必须同时满足 3 条硬要求：
   - **物理目录隔离**：所有只读/宿主权威视图统一放入 `~/.dsh/ro/` 与 `~/.dsh/run/<sessionId>/view/`，**绝不注册进 `sandboxPolicy.registerWritableRoot`**，也不作为可写目录放行。
   - **单向投影不变量（核心保证）**：Host 对 `~/.dsh/ro/` 与 `<run>/view/` 只写不读，**绝不通过 `fs.watch` 从磁盘反向加载权威策略**。即使在 `danger-full-access` / `bypass-permissions` 模式下篡改磁盘文件，对运行中策略的生效影响严格为零。
   - **写入拦截纵深防御**：保留 `0444` 作为编辑器友好提示，同时在 `dsh-fs` 总线与根级 `tools/pre-execute` 守卫中直接拒绝写入 `~/.dsh/ro/`、`<run>/view/` 及所有 `_SCHEMA.md`、`*.error.json`、`*.conflict.md`。
3. **禁止对 Agent 开放 `[rw]` 的全部高危资产清单**：
   - `auto-review-model` 的 `prompt`、`rules`、模型路由（防自批自放）。
   - `bark-notify` 的 `serverUrl`、`openUrl` 与规则（改 `serverUrl` 会直接把 `bark-notify/device` 密钥随推送发给攻击者，属于高危凭证窃取面）。
   - `acp-workbench` 的 `providers`（含 CLI 可执行 `command`、`args`、`defaultMode`、`additionalDirectories`，开放可写等价于任意命令执行与沙箱逃逸）。
   - `service-tier` 的 `tiers`（涉及计费档位）。
   - `pi-tools` 的 `pi-tools-defaults`（防篡改未来会话默认工具集实现提权）。
   - `memorial` 的 `settings`（含 `provider`/`model`/`customPrompt`，防篡改系统技能指令）。
   - `workspace-manager` 的 `mounts.json`（新增跨仓可写根只能走 `session_projects` 经宿主审批）。
   - `paseo-hub` 的 `toolWrites` 开关与密钥轮转（远端生效必须经显式 `tools/pre-execute` 审批）。
4. **`task-board` `projects.yaml` 的 `cwd` 不得隐式提权**：修改任务项目 `cwd` 仅影响用户手动点击“启动会话”的目标目录，绝不自动调用 `sandboxPolicy.registerWritableRoot`。
5. **只读读取无副作用 + `auto-review-model` 快速放行对齐**：
   - 严禁“读取某文件触发外网刷新或远端写入”。
   - 现网 `packages/auto-review-model/lib/index.js`（L35–44、L144–156）将 `READ_ONLY_TOOLS`（`read`、`read_image`、`grep`、`glob`、`find`、`ls`、`cordis_inspect`、`cordis_inspect_query`）的快速自动放行严格限制在 `within(cwd, target)` 内。为避免读取 DSH-FS 与技能配套文档每次退化为 LLM 审查，必须在 Phase 0 扩展 `auto-review-model` 的只读允许根列表，显式放行规范化后的 `~/.dsh/fs/`、`~/.dsh/ro/`、`~/.dsh/run/`、`~/.dsh/skills/`、`~/.agents/skills/`、`~/.agents/docs/` 与 `<mainRepoRoot>/.{dsh,agents/skills}/`（不含任何凭证路径，且技能目录绝不注册为可写根）。
6. **路径穿越防护**：参考 `packages/canvas/lib/workspace.js`（L63–94, L121）实现统一的 `assertRealpathWithin` + NUL 字节拒绝 + 合法 ID 字符集校验（覆盖迁移期历史 ID，防止 `prompt-shortcut` 等历史自由字符串 ID 拼路径穿越）。

---

## 3. 统一文件树与 5 个物理隔离作用域

为同时满足跨项目共享、worktree 隔离以及 **RW / RO 物理隔离**，文件树划分为 5 个明确根（提示词中永远下发展开后的规范绝对路径，不使用 `~` 或相对路径；若设置 `DSH_HOME` 则 `~/.dsh` 解析为 `path.resolve(process.env.DSH_HOME.trim())`）：

```text
~/.dsh/fs/                                      # 作用域 1A：Host 全局可写域（逐子目录注册 writableRoot）
  board/                                        # [rw] 属主：dsh-task-board
    _SCHEMA.md                                  # [ro-guarded] 目录契约与样例
    schema/
      projects.yaml                             # [rw] 项目 id/key/name/color/cwd/nextNumber/version
      stages.yaml                               # [rw] 全局及项目级阶段（含 projectId/category/position/color）
      labels.yaml                               # [rw] 全局及项目级标签（含 projectId/color）
      settings.yaml                             # [rw] { autoMoveToReviewOnTurnEnd }
      assets.json                               # [ro-guarded] ctx.attachments 图片元数据索引（上限 400）
    tasks/
      <KEY>-<N>.md                              # [rw] 单任务（YAML frontmatter 含不可变 uid + Markdown 正文）
      <KEY>-<N>.notes.jsonl                     # [rw] 备注流（每行含 id/ts/author/sessionId/body，上限 20，支持改删）
      <KEY>-<N>.error.json                      # [ro-guarded] 仅外部 CLI 异步校验失败时生成，修复后删除
      <KEY>-<N>.conflict.md                     # [ro-guarded] 仅并发 rev 冲突时生成，保留双份防丢数据
      new-<slug>.md                             # [create-only] 新建草稿，Host 赋号并原子重命名为 <KEY>-<N>.md
      _created.jsonl                            # [ro-guarded] 最近新建重命名映射（上限 200 条）
    sessions/<sessionId>.json                   # [rw] { activeTaskId, updatedAt }（上限 400）
    .migrated.json                              # [ro-guarded] storageDomain 迁移标记
  memorials/                                    # [rw] 属主：dsh-memorial（Host 全局奏折箱，支持 workspacePath: null）
    _SCHEMA.md                                  # [ro-guarded]
    _index.yaml                                 # [rw] 全局排序/置顶索引（pinned、sortOrder）
    <memId>/brief.md                            # [rw] 当前版文档 + frontmatter（兼容 sections/summary/evidence/decisions）
    <memId>/board.json                          # [rw] 空间白板（dsh-board/v1，上限 240 节点 / 384 KiB）
    <memId>/annotations.jsonl                   # [ro-guarded] 用户朱批（含 shortId/quote/imageAnchor/shape/state）
    <memId>/decision.json                       # [ro-guarded] 用户已选决策（pickedOptions: Record<sectionId, optionId[]>）
    <memId>/revisions/v<N>.md                   # [ro-guarded] 只读历史版本快照（上限 6 版，含 author/baseVersion/addressed）
    new-<slug>/brief.md                         # [create-only] 新建草稿，Host 分配 <memId>
    .migrated.json                              # [ro-guarded]
  roles/                                        # [rw] 属主：dsh-roles
    _SCHEMA.md                                  # [ro-guarded]
    _order.yaml                                 # [rw] 角色显示顺序数组（对应现有数组顺序与 move 操作）
    <roleId>/ROLE.md                            # [rw] 含 rev/id/name/icon/description/builtin/localSkills/updatedAt + 正文（<=40,000 字符）
    <roleId>/skills/<skillName>/SKILL.md        # [rw] 角色专属技能（<=20 个/角色，正文 <=60,000 字符，禁止与 localSkills 同名）
    sessions/<sessionId>.json                   # [rw] { roleId, at }（保留 at 以维持 MAX_SESSIONS=2000 LRU）
    .migrated.json                              # [ro-guarded]
  snippets/                                     # [rw] 属主：dsh-prompt-shortcut
    _SCHEMA.md                                  # [ro-guarded]
    _meta.yaml                                  # [rw] { sampleHidden, order: [<id>, ...] }
    <safeId>.md                                 # [rw] frontmatter（id/title/pinnedAt/usedAt）+ body（<=200 条，单条 <=16,000 字符）
    .migrated.json                              # [ro-guarded]
  prefs/                                        # [rw] 每文件单一属主，禁止多插件合写同一文件
    _SCHEMA.md                                  # [ro-guarded]
    model-favorites.yaml                        # [rw] 属主：dsh-model-favorites（上限 200）
    session-groups.yaml                         # [rw] 属主：dsh-session-groups（字段 id/name/sessionIds/pinned，上限 200）
    cheat-sheet.yaml                            # [rw] 属主：dsh-cheat-sheet（{ pinned: [...] }）
  paseo/                                        # [rw] 属主：dsh-paseo-hub（纯本地 GitOps 草稿，需 paseo_sync 才生效）
    _SCHEMA.md                                  # [ro-guarded]
    triggers/<name>.yaml                        # [rw] 远端 trigger 本地副本（顶部保留 # revisionId: <uuid>）
    projects/<slug>/.paseo/...                  # [rw] legacy 配置包（1–100 文件，单文件 <=1,000,000 字符）

~/.dsh/ro/                                      # 作用域 1B：Host 全局只读投影域（永不注册 writableRoot，只写不读）
  mounts.json                                   # [ro] 已启用插件自注册清单
  board/runtime.json                            # [ro] 关联会话实时运行态（idle|running|ready|needs_attention + reason/detail）
  prefs/cheat-sheet-usage.json                  # [ro] { counts, manualCounts, manualBackfilled }
  config/
    auto-review/prompt.md                       # [ro] 单向镜像（权威源在 configEditor，上限 64 KB）
    auto-review/rules.yaml                      # [ro] 单向镜像（off/shadow/enforce + 模型路由）
    bark-notify.yaml                            # [ro] 单向镜像（13 项规则，不含 device 密钥，严禁 RW）
    service-tiers.yaml                          # [ro] 单向镜像（权威源在 profile configEditor，严禁 RW）
    model-efforts.yaml                          # [ro] 单向镜像（权威源在 profile configEditor，扁平 efforts 映射）
    title-model.yaml                            # [ro] 单向镜像（反映原生标题生成器有效配置）
    memorial.yaml                               # [ro] 单向镜像（memorial 全局 settings，不含密钥）
    pi-tools-defaults.json                      # [ro] 单向镜像（pi 预设默认工具 include/exclude）
  acp/
    providers/<providerId>.yaml                 # [ro] 单向镜像（含 CLI command/args/modes，严禁 RW 防命令注入）
    templates.json                              # [ro] 8 个内置 CLI 预设模板
    usage.json                                  # [ro] 最近一次手动查询的配额缓存（非轮询）
  paseo/
    status.json                                 # [ro] 最近拉取的 Hub 状态/项目/资源清单
    runs/<runId>/journal.jsonl                  # [ro] 已拉取的远端运行日志
  github/<host>/<owner>/<repo>/                 # [ro] 跨会话、跨子代理共享的仓库级 GitHub 缓存（LRU 100 PR + 100 Issue，过期保留不删，带 fetchedAt）
    index.json                                  # [ro] 已缓存 PR/Issue 索引与 fetchedAt
    overview.json                               # [ro] 仓库概览（5m TTL）
    prs/<num>/detail.md                         # [ro] 已读 PR 完整正文 + 评论 + 改动文件概览（frontmatter 含 fetchedAt）
    prs/<num>/checks.json                       # [ro] CI 检查状态（30s TTL，含 fetchedAt）
    issues/<num>/detail.md                      # [ro] 已读 Issue 完整正文 + 评论（frontmatter 含 fetchedAt）
  logs/
    bark-notify.jsonl                           # [ro] 新增：脱敏推送审计日志（按条数/体积轮转）
    auto-review/<sessionId>.jsonl               # [ro] 审查拦截日志（<=300 会话 × 200 条）

<mainRepoRoot>/.dsh/                            # 作用域 2：主项目协作域（锚定 git-common-dir 对应主仓根；非 Git 回退 cwd）
  shared/<topic>/<agentName>.md                 # [rw] 多 Agent 异步协作黑板（worktree 子代理与主会话共享）
  boards/<slug>-<suffix>.board.json             # [ro-mirror] 保留既有 memorial 白板工作区镜像兼容

<cwd>/.dsh/                                     # 作用域 3：分支 / Worktree 域（已在 cwd 写边界内）
  canvases/
    _SCHEMA.md                                  # [ro-guarded]
    <slug>.canvas.{tsx,html,svg}                # [rw] 已有：画布源码（支持工作区任意子目录，深度 <=4）
    .meta/
      .gitignore                                # [ro-guarded] 内容 "*"，避免机器本地元数据污染用户 git status
      index.json                                # [ro-guarded] 相对路径 -> <key> 映射表
      <key>/state.json                          # [ro-guarded] useCanvasState 持久化交互态
      <key>/diagnostics.json                    # [ro-guarded] 最新策略与 TS 诊断（{ ok, kind, errorCount, diagnostics, summary, compiledAt }）
      <key>/revisions/                          # [ro-guarded] 历史版本快照（上限 25 版）

~/.dsh/run/<sessionId>/                         # 作用域 4：会话运行态域（workspace/session-archived 与 session/disposed 后按策略清理）
  scratch/                                      # [rw] 仅此子目录注册 writableRoot（突破 codemode store() 16 KB / 64 KB 上限）
    <key>.json
  view/                                         # [ro] 永不注册 writableRoot（Host 单向只读快照）
    annotations/
      turn-<turn>-<batchId>.jsonl               # [ro] 不可变轮次批次快照（解决消费前清空竞态）
      pending.jsonl                             # [ro] 当前待消费视图（供观测，不作为已派发指针目标）
      all.json                                  # [ro] 全量会话标注（上限 80 条）
    agents/
      tree.json                                 # [ro] 协作树总览
      <name>/status.json                        # [ro] 子代理引擎、模型、状态、cwd、待审批数
      <name>/result.md                          # [ro] 子代理最近 1–5 轮 assistant 回复
      <name>/trace.jsonl                        # [ro] 原始 ACP 事件流（按需流式落盘）
    github/
      repo.json                                 # [ro] 当前仓库标识及指向 ~/.dsh/ro/github/<host>/<owner>/<repo>/ 的 cacheRoot 路径
      links.json                                # [ro] 持久化手动关联链接（源自 github_panel storageDomain）
      mentions.json                             # [ro] 会话提及引用（3m 缓存）
    skills/
      index.json                                # [ro] 当前会话 ctx.skills.list() 生效技能清单（含真实路径与来源）
      runtime/<name>.md                         # [ro] 仅导出无本地磁盘文件的运行时动态技能（如 memorial/canvas/角色内联技能）
    workspaces/
      mounts.json                               # [ro] 当前会话已挂载附加项目目录
      inventory.json                            # [ro] 最近一次清理巡检快照（由 cleanup-scan 生成）
    side-chat/thread.md                         # [ro] 当前会话唯一 /btw 侧栏追问归档
    explanations/<messageId>-<hash8>.md         # [ro] Wait, what? 解释缓存（保留路由/prompt 哈希区分）
    search-cache/<ts>-<slug>.md                 # [ro] web-access 搜索结果落盘缓存
```

### 3.1 文件数量与 Watcher 规模基线（估算值）

| 使用阶段 | 典型数据规模 | 文件总数 | 磁盘占用（不含图片） | 目录 Watcher 数 |
| --- | --- | --- | --- | --- |
| 冷启动 | 1 项目、1 活跃会话、4 内置角色 | ~30–40 个 | < 120 KB | 5–6 个（仅 RW 域） |
| 日常重度（6 个月） | 100 任务、20 奏折、10 角色、30 话术、8 画布、4 引擎、10 近期会话 | ~450–600 个 | ~6–18 MB | 6–10 个 |
| 极端上限 | 500 任务、80 奏折、20 活跃会话、含长 trace | ~1,800–2,400 个 | ~40–90 MB | < 20 个 |

> 注：由于 `~/.dsh/ro/` 与 `~/.dsh/run/<sid>/view/` 严格单向导出，**不为其创建任何 `fs.watch`**，显著降低文件描述符与回调开销。

---

## 4. 全部 39 个插件迁移矩阵（对齐 HEAD `8b62ece`）

| 包目录 | 层级 / 改造模式 | 现存存储 / 后端 / 工具（源码实测） | 目标文件位置 | 工具与范围决策 |
| --- | --- | --- | --- | --- |
| `task-board` | Tier 1 · 读写文件化 | `task_board`（global）· `board_read`, `board_write`（25 actions / 50 字段）· 无 SSE · 含 `assets` | `~/.dsh/fs/board/` + `~/.dsh/ro/board/runtime.json` | Phase 4 软退役（`optInTools` + `codemodeTools` + ACP 同步） |
| `memorial` | Tier 1 · 读写文件化 | `memorial`（global）+ `.dsh/boards/` · `memorial_submit`, `memorial_read`, `memorial_board` · 无 SSE | `~/.dsh/fs/memorials/` + `~/.dsh/ro/config/memorial.yaml`（保留 `.dsh/boards/` 镜像） | Phase 4 软退役（保留 `dsh-memorial` Skill 并更新指引） |
| `roles` | Tier 1 · 读写文件化 | `roles`（global + `sessions` 表）· `roles`（12 actions）· 有 SSE | `~/.dsh/fs/roles/` | Phase 4 软退役（保留激活角色内存缓存与 `catalog` / `#role` 替代） |
| `canvas` | Tier 1 · 补齐元数据 | `canvas`（`per-record`: `sessions`/`states`/`revisions`）+ `.dsh/canvases/` · `canvas_write`, `canvas_check`, `canvas_state` · 有 SSE | `<cwd>/.dsh/canvases/.meta/<key>/` + `index.json` + `.gitignore` | `canvas_write`/`canvas_state` 软退役；**保留 `canvas_check`（codemode）支持无落盘 dry-run** |
| `prompt-shortcut` | Tier 1 · 读写文件化 | `prompt_shortcut`（global）· 无工具 · 无 SSE | `~/.dsh/fs/snippets/` | 无工具（补全 `_SCHEMA.md` 与路径安全 ID 映射） |
| `annotations` | Tier 2 · 只读批次投影 | `annotations`（global）· 无工具 · 无 SSE · `pre-step` 上限 24 KiB | `<run>/view/annotations/turn-<N>-<id>.jsonl` + `pending.jsonl` + `all.json` | 保留 `source.kind = 'annotations'` 与 `firstUserIndex` 前插；>1024B 改指不可变批次文件 |
| `model-favorites` | Tier 2 · 独立文件化 | `model_favorites`（global）· `model_favorites`（7 actions）· 无 SSE | `~/.dsh/fs/prefs/model-favorites.yaml` | Phase 4 软退役 |
| `session-groups` | Tier 2 · 独立文件化 | `session_groups`（global）· `session_groups`（9 actions）· 有 SSE | `~/.dsh/fs/prefs/session-groups.yaml` | Phase 4 软退役（保留 `pinned` 字段名） |
| `cheat-sheet` | Tier 2 · 读写分离 | `cheat_sheet`（global）· `cheat_sheet`（2 actions） | `~/.dsh/fs/prefs/cheat-sheet.yaml` + `~/.dsh/ro/prefs/cheat-sheet-usage.json` | Phase 4 软退役（保留 `manualBackfilled`） |
| `title-model` | Tier 2 · 单向只读镜像 | 经 `configEditor` 直改原生 `@deepseek-ai/dsh-session-title-*` · `title_model`（2 actions） | `~/.dsh/ro/config/title-model.yaml` | **保留 `title_model` 在 codemode**（跨 profile 桥接原生条目，文件化得不偿失） |
| `service-tier` | Tier 2 · 单向只读镜像 | profile `configEditor` (`tiers`) · 无工具 | `~/.dsh/ro/config/service-tiers.yaml` | 无工具（权威源留 `configEditor`，防计费档位越权） |
| `model-reference` | Tier 2 · 单向只读镜像 | profile `configEditor` (`efforts`) + `#model(...)` `pre-step` · 无工具 | `~/.dsh/ro/config/model-efforts.yaml` | 无工具（保留 `efforts` 自动落盘与 `#model` 注入，不强塞 RW 文件） |
| `auto-review-model` | Tier 2 · 只读镜像 + 日志 | profile `configEditor` + `auto_review_log`（`per-record`）· 有 SSE · 无工具 | `~/.dsh/ro/config/auto-review/` + `~/.dsh/ro/logs/auto-review/<sid>.jsonl` | 无工具；**Phase 0/2 扩展 `ruleAllows` 放行 DSH-FS 只读根** |
| `bark-notify` | Tier 2 · 只读镜像 + 新日志 | profile `configEditor`（13 键）+ `bark-notify/device` 凭证 · 无工具 · 现无日志 | `~/.dsh/ro/config/bark-notify.yaml` + `~/.dsh/ro/logs/bark-notify.jsonl` | 严禁 RW（防改 `serverUrl` 窃密）；日志为新增功能且必须 `redactSecret` |
| `github-panel` | Tier 2 · 仓库级只读缓存 + 显式拉取 | `github_panel`（存手动关联链接）+ 内存 `TtlCache`（5m/5m/3m/30s）· `pre-step` 上限 12 KiB（按提及触发） | `~/.dsh/ro/github/<host>/<owner>/<repo>/`（跨会话共享详情与检查，LRU 100）+ `<run>/view/github/{repo,links,mentions}.json` | 新增极简只读 `github_fetch` 工具（`codemode`，`overview\|pr\|issue\|checks`），与面板/`pre-step`/手动关联四路统一写入仓库缓存 |
| `pi-mcp` | Tier 2 · 保持现状 | 热监听 `~/.pi/agent/mcp.json` + profile `configEditor`（`disabledServers`/`eagerServers`）· 无工具 | 复用 `~/.pi/agent/mcp.json`（v1 裁掉 `<run>/tools/*.d.ts`） | 无工具 |
| `pi-tools` | Tier 0 · 校验钩子与 `scratch/` | `pi_tools_defaults` + `sessionProjections` + 9 工具 | `~/.dsh/ro/config/pi-tools-defaults.json` + `<run>/scratch/` | 保留核心工具 + `codemode` + `tool_search`；根级入口承载总线与沙箱授权 |
| `config-backup` | Tier 2 · 新增第 5 类白名单源 | 备份 4 类资产（`configEditor` / `storageDomain` / profile 文件 / 加密凭证，AES-256-GCM，10 MB 上限） | 保留原 4 类 + 新增 `~/.dsh/fs/` 白名单打包与还原 | 无工具（见第 5.7 节防重复、权限恢复、`$HOME` 归一化与旧备份兼容） |
| `acp-workbench` | Tier 3 · 混合（只读配置 + `/proc` 视图） | `acp_workbench`（`per-record`, 5 表）· 宿主工具 3 个（`list_providers`/`spawn_agent`/`read_agent_result`）+ MCP 工具 3 个（`list_agents`/`send_message`/`interrupt_agent`） | `~/.dsh/ro/acp/` + `<run>/view/agents/` | 查询投影为只读文件；**保留 `spawn_agent`/`send_message`/`interrupt_agent` 及按需 `list_providers` 降级** |
| `paseo-hub` | Tier 3 · GitOps 两段式 | `paseo_hub`（`per-record`: daemon/本地 runs/events）+ 2 凭证 · `paseo_hub`（10）+ `paseo_hub_write`（4） | `~/.dsh/fs/paseo/` + `~/.dsh/ro/paseo/`（保留 `paseo_hub` 域存 daemon/本地记录） | 收敛为完整 `paseo_sync`（见第 6.7 节，保留全部 7 类能力 + 显式 `tools/pre-execute` 审批卡） |
| `workspace-manager` | Tier 3 · 只读投影 + 提权工具 | `workspace_manager_projects`（global）· `session_projects` | `<run>/view/workspaces/{mounts,inventory}.json` | 保留 `session_projects`（补强显式审批策略说明） |
| `web-access` | Tier 3 · 产物落盘 | profile `configEditor` · `grok_search`, `openai_search` | `<run>/view/search-cache/<ts>-<slug>.md` | 保留搜索工具，回传摘要 + `cachePath` |
| `image-gen` | Tier 3 · 补 sidecar | profile `configEditor`（默认 `<cwd>/generated-images`）· `openai_image`, `grok_image` | `<cwd>/<outputDir>/*.{png,meta.json}`（沿用 `sandboxPolicy`） | 保留生图工具，不强迁 `<mainRepoRoot>` 避免 worktree 沙箱冲突 |
| `side-chat` | Tier 3 · 只读导出 | 内存 `BtwRuntime`（`MAX_THREADS=64`，按 `sessionId` 单线程）· 无工具 | `<run>/view/side-chat/thread.md` | 无工具（`/btw` 仍禁用工具） |
| `message-actions` | Tier 3 · 产物落盘 | `message_actions`（`per-record`, 上限 200）+ profile `configEditor` · `message_actions`（4 actions） | `<run>/view/explanations/<msgId>-<hash8>.md` | 保留触发与设置工具（保留哈希键区分路由/prompt） |
| `branch-switcher` | Tier 3 · 强副作用 | 无存储域 · `branch_switcher` | 无 | 保留 `branch_switcher` |
| `git-changes` | Tier 4 · 保持现状 | **514 行 Host 后端**（`POST /git-changes/commit-push` + profile 模型配置）· 无工具 | 不文件化 | 无工具（原 v1 与 README 误标为纯前端） |
| `message-edit` | Tier 4 · 保持现状 | 会话事件流 `surfaceOp` + `pre-step` · 无工具 | 不文件化 | 无工具 |
| `keep-awake` | Tier 4 · 保持现状 | 41 行纯 Host（`caffeinate -i -w <pid>`） | 不文件化 | 无工具 |
| `diagram-preview` | Tier 4 · 暂不纳入 v1 | 纯前端（1 行 `lib/index.js`），浏览器下载导出 | v1 不新增后端写盘路由 | 留作独立需求 |
| `ai-mascot` | Tier 4 · 保持现状 | 纯前端 + 1 个 `localStorage` key | 不迁移（v1 裁掉 `prefs/ui.json`） | 无工具 |
| `open-in-default` | Tier 4 · 保持现状 | 纯前端 + 1 个本机应用 `localStorage` key | 不迁移（属本机应用偏好） | 无工具 |
| `session-jump` | Tier 4 · 保持现状 | 纯前端 + 1 个 `localStorage` key | 不迁移（v1 裁掉 `prefs/ui.json`） | 无工具 |
| `mobile-boost` | Tier 4 · 保持现状 | 纯前端（无任何 `localStorage` 或偏好项） | 不文件化 | 无工具 |
| `quote-jump` / `recent-sessions` / `subagent-model` / `subagent-peek` / `tool-lens`（5 包） | Tier 4 · 保持现状 | 纯前端视图（2–3 行 `lib/index.js`） | 不文件化（`tool-lens` 自动受益） | 无工具 |

---

## 5. 核心协议与技术契约

### 5.1 轻量跨插件总线（`Symbol.for`）与磁盘清单 `mounts.json`

为兼顾**单插件独立安装**、**避免 `preset-pi` Cordis 泄漏崩溃**及**满足 `dsh/require-declared-inject`**，采用「进程内 `Symbol.for` 单例总线 + 磁盘只读清单」双轨机制：

1. **进程内总线 `globalThis[Symbol.for('dsh-plugins.dsh-fs.bus.v1')]`**（对齐 `packages/service-tier/lib/pi-ai-hook.js` 与 `packages/pi-tools/lib/pi-ai-hook.js` 已验证模式）：
   - 每个接入插件在自身 `lib/dsh-fs.js` 中包含 ~120 行零依赖辅助模块，调用 `getDshFsBus()` 惰性初始化或复用同一进程单例。
   - 总线接口：

```js
export const BUS_KEY = Symbol.for('dsh-plugins.dsh-fs.bus.v1')
export const BUS_VERSION = 1

export const DSH_FS_BUS_CONTRACT = {
  version: 1,
  registerMount(descriptor) {}, // 返回 disposer；descriptor 含 { id, plugin, scope, root, mode: 'rw'|'ro', schemaFile?, summary, validateWrite?, commitWrite? }
  listMounts() {},              // 按 id 字母序返回只读快照，同时触发防抖写出 ~/.dsh/ro/mounts.json
  resolveHandler(canonicalPath) {},
  async validateWrite({ path, canonicalPath, beforeText, afterText, sessionId, cwd }) {},
  async commitWrite({ path, canonicalPath, beforeText, afterText, sessionId, cwd, result }) {},
  subscribeChanges(listener) {}, // 供共享轻量 SSE 推送 { mount, rev, path }
  emitChange({ mount, rev, path }) {},
}
```

   - **绝对不通过 `ctx.provide('dshFs', ...)` 暴露**，彻底规避 `preset-pi` 隔离域限制与 Oxlint `dsh/require-declared-inject` 报错；且不装 `pi-tools` 时各插件仍可通过同一总线维护 `mounts.json` 与共享变更通知。

2. **磁盘只读清单 `~/.dsh/ro/mounts.json`**（位于只读根 `~/.dsh/ro/`，由总线在挂载变更后经串行队列防抖原子写出）：

```json
{
  "version": 1,
  "mounts": [
    {
      "id": "board",
      "plugin": "dsh-task-board",
      "scope": "global-rw",
      "root": "/Users/me/.dsh/fs/board",
      "mode": "rw",
      "schemaFile": "/Users/me/.dsh/fs/board/_SCHEMA.md",
      "summary": "Kanban tasks, projects, stages, notes (tasks/*.md)"
    }
  ]
}
```

### 5.2 沙箱可写根生命周期管理（解决默认 `workspace-write` 拦截）

宿主默认 `workspace-write` 模式下，`SandboxedFileSystem` 与 `ctx.sandbox.confine` 仅允许写入 `[canonical(workspaceRoot), ...additionalWritableRoots, /tmp, os.tmpdir()]`。若不注册可写根，**所有原生 `pi-tools` / DSH 工具对 `cwd` 外路径的写入都会直接报错 `FS_SANDBOX_DENIED`**。

在根级入口（`packages/pi-tools/lib/index.js` 的根级 `presentationOnly` 路径，或任一已装 DSH-FS 插件的幂等根级守护器，按 `bus.sandboxAttached` 去重确保全进程仅装一次）注册 `SandboxGrantManager`（对齐 `packages/workspace-manager/lib/projects.js` L302–386）：

1. 通过 `ctx.inject(['sandboxPolicy'], scope => ...)` 安全获取 `sandboxPolicy`（遵守 `dsh/require-declared-inject`）。
2. 监听 `session/created`、`agent/created`、`agent/pre-step`、`session/disposed` 以及 `bus` 挂载变更：
   - 仅枚举当前已注册且 `mode === 'rw'` 的挂载根目录（如 `~/.dsh/fs/board`、`~/.dsh/fs/memorials`、`~/.dsh/fs/roles`、`~/.dsh/fs/snippets`、`~/.dsh/fs/prefs`、`~/.dsh/fs/paseo`）、会话临时写目录 `~/.dsh/run/<sessionId>/scratch`、以及主仓黑板 `<mainRepoRoot>/.dsh/shared`（当会话位于 worktree 时）。
   - **严禁注册 `~/.dsh/fs` 整体未分类根目录、严禁注册 `~/.dsh/ro`、严禁注册 `~/.dsh/run/<sessionId>/view`！**
   - 对每个目标目录先 `await mkdir(dir, { recursive: true })`，再 `await realpath(dir)`（校验非软链、确实为目录，规避宿主 `sandbox/src/roots.ts` L36–50 抛出 `SandboxInvalidRootError`），随后调用 `policy.registerWritableRoot(session, canonicalDir)`，按 `WeakMap<Session, Map<dir, disposer>>` 缓存并在 `session/disposed` 与插件卸载时全量释放。
3. **显式记录平台与模式边界**：
   - `read-only` 沙箱模式下，宿主忽略所有 `additionalWritableRoots`，写盘必然失败（符合只读语义）。
   - Windows 上 `registerWritableRoot` 仅对 Harness 文件工具生效，不改变子进程 `bash`/`pwsh` 权限；所有核心写操作应优先通过 `write`/`edit` 而非 shell 重定向。
   - 会话归档（`workspace/session-archived`）时清理 `~/.dsh/run/<sessionId>/`（若后续触发 `workspace/session-unarchiving`，在下次 `agent/pre-step` 重建目录与视图即可）。

### 5.3 `pi-tools` 与宿主写入拦截、规范化落盘与 `codemode` 错误契约

基于对 `packages/pi-tools/lib/index.js`（L181–297）、`packages/pi-tools/lib/pi.js` 与 `packages/pi-tools/lib/generated/moe-execute.js`（L449–457）的实测，按以下精确契约实现同步校验：

1. **双路径拦截（`write` 与 `edit`）**：
   - 在 `packages/pi-tools/lib/index.js` 中同时包装 `operations.edit.writeFile` 与 `operations.write.writeFile`（原 L181–195 仅包装了 `edit`）。
   - 写入前先解析目标规范路径（包含对不存在新文件的父目录 `realpath` 校验，防止符号链接逃逸）；命中 `~/.dsh/ro/`、`<run>/view/`、`_SCHEMA.md`、`*.error.json`、`*.conflict.md` 时直接拒绝（`code: 'read_only_path'`）。
   - 命中 `bus.resolveHandler(canonicalPath)` 时调用 `await handler.validateWrite({ path, canonicalPath, beforeText, afterText, sessionId, cwd })`：
     - **校验失败**：**不落盘**；将错误信封记录到闭包 `interceptedError` 并中断底层写盘，使外层在 L289 前构造 `{ isError: true, content: [{ type: 'text', text: formatValidationError(envelope) }], structuredContent: envelope }`，确保 `errors.set` 与 `executor?.rememberStructuredError` 正常执行（禁止在 `ops.writeFile` 中直接抛出未包装异常绕过 L289）。
     - **校验成功**：若返回 `{ normalizedText, canonicalPath, meta }`（如递增 `rev` 或将 `new-<slug>.md` 直接赋号为 `PROJ-13.md`），底层直接把 `normalizedText` 原子写入 `canonicalPath`（同步路径不在磁盘留下 `new-<slug>.md` 残留文件），然后调用 `commitWrite` 更新内存索引与广播变更，并用 `canonicalPath` 更新 `file`、`meta.path`、`meta.diffs` 与 `readTracker.invalidate`，同时在返回文本末尾附加单行机器可读回执：`DSH_FS_COMMIT {"canonicalPath":"...","id":"PROJ-13","rev":1}`。
2. **保持 `codemode` `try/catch` 与既有脚本兼容（不加 `outputSchema`）**：
   - `moe-execute.js` L449–457 在工具具备 `outputSchema` 且 `structuredContent !== undefined` 时会对 `isError: true` 直接 `return` 而不 `throw`。因此，**不给 `write`/`edit` 添加 `outputSchema`**。
   - 校验失败文本固定采用双行格式：第 1 行为人类可读摘要，第 2 行为 `DSH_FS_ERROR <single-line JSON>`。这样 `codemode` 中 `await tools.write(...)` / `await tools.edit(...)` 失败时必然 `throw new Error(text)`，脚本可在 `try/catch` 内解析 `DSH_FS_ERROR` 中的 `code`/`field`/`allowed` 完成单轮自修；成功时仍返回文本（含 `DSH_FS_COMMIT {...}`），100% 兼容既有脚本。
3. **不修改 Pi `write` Schema（不加 `append: true`）**：
   - Pi 1.7.0 `write` 工具带 `constrainedSampling` 且参数固定为 `{ path, content }`；`task-board` 备注上限 20 条且需支持改删，直接用 `edit` 或小文件 `write` 即可，无需改动上游工具 Schema。
4. **非 `pi` 预设的根级防护**：
   - 在根级注册轻量 `ctx.on('tools/pre-execute', ...)` 守卫：当非 `pi` 预设调用宿主内置 `write`/`edit`/`apply_patch`/`str_replace_editor` 试图写入 `~/.dsh/ro/`、`<run>/view/` 或受管只读文件时直接 `deny`；对受管 RW 路径则允许落盘并由对应插件的 `fs.watch` 异步校验兜底。

### 5.4 原子写与 SHA-256 回声抑制

所有插件的磁盘读写必须完全异步（遵守 `dsh/no-server-hot-sync-fs`）：

1. 生成临时文件：`<dir>/.<basename>.tmp.<pid>.<randomHex6>`。
2. `await writeFile(tmp, content, { mode: readOnly ? 0o444 : 0o644 })`。
3. 计算 `sha256(content)`，记录到 `recentWrites: Map<canonicalPath, { hash, expiresAt }>`（TTL `5000 ms`）。
4. `await rename(tmp, targetPath)`（Windows 上若原文件为 `0444`，先 `chmod(targetPath, 0o644)` 再 `rename` 后按需 `chmod` 回 `0o444`）。
5. 仅对 RW 目录建立目录级 `fs.watch`（debounce `120 ms`）：收到事件后异步 `readFile` 并计算 `sha256`，命中 `recentWrites` 且未过期则跳过，杜绝 macOS FSEvents 合并/乱序导致的写回循环。

### 5.5 乐观并发锁（`rev`）、新建赋号与软删除

- **固定 frontmatter 键序**：序列化 Markdown 文件时按 `_SCHEMA.md` 固定键序输出，省略 `null` 可选字段，避免无意义 diff 破坏 `edit` 精确匹配。
- **`rev` 校验**：
  - `rev` 为正整数，固定在 frontmatter 第一行。
  - 同步路径（`pi-tools`）：校验 `before.rev === current.rev` 且 `after.rev === current.rev`（允许 Agent 保持 `rev` 不变）；不匹配时同步拒绝并返回 `code: 'rev_conflict'` 与 `currentRev`。通过后 Host 递增 `rev = current.rev + 1` 并落盘。
  - 异步路径（外部 ACP CLI / 外部编辑器）：`fs.watch` 检测到磁盘 `rev !== current.rev`（缺省或过期）时，**不覆盖内存有效态**，将外部写入内容另存为 `<stem>.conflict.md`，写回当前有效态到原文件，并生成 `<stem>.error.json`（`code: 'rev_conflict'`）。
- **新建防撞号（`new-<slug>.md`）**：
  - 编号实体（如 `task-board` 的 `<KEY>-<N>.md`、`memorial` 的 `<memId>/brief.md`）禁止 Agent 自行猜测编号。
  - 写入 `new-<slug>.md`（省略 `rev`/`id`/`uid`）。Host 在串行队列中递增项目 `nextNumber`（或分配 `mem_<id>`），补齐 `rev: 1`、`uid`、`id` 并落盘为正式路径。同步路径直接回传 `DSH_FS_COMMIT`；异步路径重命名后追加记录至 `_created.jsonl`（保留最近 200 条）。
- **实体重命名与软删除**：
  - 任务更换 `project` 或项目变更 `key` 时，按不可变 `uid`（`tsk_...`）追踪实体，Host 原子将旧 `<OLD_KEY>-<N>.md`（及 `.notes.jsonl`）重命名为新 `<NEW_KEY>-<M>.md` 并保持 `sessionLinks`/`parent`/`assets` 不丢。
  - 关闭/取消任务修改 `stage` 为 `completed`/`cancelled` 类阶段；若外部物理 `unlink` 文件，记录 tombstone 日志而不静默永久抹除历史引用。

### 5.6 统一机读错误回执格式

同步报错（`DSH_FS_ERROR <json>`）与外部异步 `<stem>.error.json` 共用以下结构，校验失败必须附带合法枚举 `allowed`：

```json
{
  "ok": false,
  "code": "invalid_field",
  "path": "/Users/me/.dsh/fs/board/tasks/PROJ-12.md",
  "line": 6,
  "field": "stage",
  "got": "reviewing",
  "allowed": ["stg_todo", "stg_in_progress", "stg_review", "stg_done", "stg_cancelled"],
  "hint": "Keep rev: 6 unchanged and set stage to one of the allowed stage IDs or exact names."
}
```

标准错误码：`invalid_yaml`、`missing_field`、`invalid_field`、`rev_conflict`、`read_only_path`、`size_limit_exceeded`、`invalid_jsonl_line`、`invalid_id`。

### 5.7 平滑迁移、内存策略、Web UI 实时刷新与 `config-backup` 契约

1. **首次启动迁移与回滚保留**：
   - 若目标目录不存在 `.migrated.json` 且旧 `storageDomain` 非空，先全量导出到磁盘并校验可读，再写 `.migrated.json`（`{ version: 1, migratedAt, sourceDomain, itemCount }`）。**不删除旧 `storageDomain`**，保留作为回滚备份。旧 `storageDomain.open()` 仍须遵守 `dsh/safe-storage-domain-open`。
2. **内存索引策略（修正同步约束）**：
   - 列表与检索走轻量内存索引；大段正文（如 `memorial` 历史版本、长 `trace.jsonl`）按需异步读盘。
   - **例外（同步热路径必须留内存）**：`roles` 的 `ctx.systemPrompt.section` 回调是**同步函数**，当前会话激活角色（及最近热角色）的 `prompt` 与 `skills` 必须驻留内存缓存，由 `fs.watch` / `commitWrite` 异步刷新。
3. **Web UI 实时刷新策略（解决 4 个无 SSE 插件的同步缺口）**：
   - `canvas`、`roles`、`session-groups`、`auto-review-model`、`acp-workbench` 沿用既有 `/events` SSE。
   - 当前无 SSE 的 `task-board`、`memorial`、`prompt-shortcut`、`annotations` **不各自新建 `new EventSource`**（遵守 `dsh/no-new-always-on-observers` 与本地 HTTP/1.1 连接限制），改用两级同步：
     1. 聊天内写入：客户端监听工具卡片（除既有 `board_write`/`memorial_submit` 外，扩展匹配 `write`/`edit` 的受管路径前缀）触发防抖 `scheduleRefresh()`。
     2. 外部编辑器写入：由根级总线提供**单一共享轻量端点 `GET /dsh-fs/events`**（仅发 `{ mount, rev }` 失效通知，不传全量数据），仅在插件页面可见（`document.visibilityState === 'visible'`）时复用连接，并同步登记至 `scripts/oxlint-plugin.mjs` 白名单与 `scripts/validate.mjs` 校验。
4. **`config-backup` 演进契约（保留 4 类 + 新增第 5 类）**：
   - 保留既有 4 类备份（profile `configEditor`、宿主与未迁移 `storageDomain`、`AGENTS.md`/`cordis.patch.yml`、可选加密凭证），**新增第 5 类：白名单化的 `~/.dsh/fs/` 持久文件**。
   - **严格排除**：`~/.dsh/ro/`、`~/.dsh/run/`、`board/sessions/*`、`roles/sessions/*`、`*.error.json`、`*.conflict.md`、`_created.jsonl`、`.migrated.json`、`paseo/` 远端副本。
   - 备份还原必须处理：按 `mounts.json` 仅还原已安装插件的数据；对含本机绝对路径的字段（如 `projects.yaml` 的 `cwd`）走 `normalizeHomePaths`/`expandHomePaths`；防止已迁移插件同时导出旧 `storageDomain` 与 `~/.dsh/fs/` 导致双源重复；兼容将旧 v1 备份（含 `storageDomain` 数据）还原到已迁移 DSH-FS 实例；控制打包体积在 10 MB 请求上限内（超限时明确提示裁剪大附件或分包）。

### 5.8 `acp-workbench` 外部 CLI 适配（诚实按能力分级）

基于对 `packages/acp-workbench` 源码核验，4 项精确改造点如下：

1. **由 `native.js` 计算并向 `manager.connect()` 传入 `additionalDirectories`**（`packages/acp-workbench/lib/native.js` L1353–1358、L3116 与 `lib/manager.js` L1573–1620）：
   - `manager.js` 本身不知 DSH `sessionId` 与 `<mainRepoRoot>`，需在 `native.js` 发起 `connect()` 前先 `mkdir` 确保 `~/.dsh/fs`、`~/.dsh/ro`、`<mainRepoRoot>/.dsh`、`~/.dsh/run/<sid>` 存在（否则 `resolveAdditionalDirectories` L1486–1494 会静默跳过不存在目录），再作为 `additionalDirectories` 传给 `manager.connect()`（不超过 `MAX_ADDITIONAL_DIRS = 32`）。
   - **引擎能力分级**：`manager.js` L1577 仅在 CLI 握手宣告 `sessionCapabilities.additionalDirectories` 时发送该字段（目前 Antigravity 与 Pi RPC 桥接支持；Pi RPC 仅将其注入提示词而非沙箱白名单）。Claude Code / Codex / Grok Build 等未宣告该能力时，若需免重复目录审批，需在 `lib/adapters.js` 显式适配其原生 CLI 参数（如 Claude Code 支持 `--add-dir` 时按探测结果注入），否则在 `default` 模式下会保留一次目录确认提示，且避免发送不被支持的扩展字段触发 `-32602` 回退丢弃所有扩展项。
2. **L0 路由通过首轮 `user` `snapshot` 下发**（`packages/acp-workbench/lib/native.js` L3369–3453、`lib/adapters.js` L367–418、`lib/continuations.js` L84–115）：
   - Claude Code 与 Codex 将 `system` 视为 `cli-owned`（`DEFAULT_CONTEXT_POLICY.systemPromptAppend: false`），且 `native.js` L3392 会过滤 `kind === 'runtime-context'`。
   - L0 路由在 ACP 会话必须通过 `agent/pre-step` 以 `source: { kind: 'dsh-fs', form: 'snapshot', sections: [{ name: 'dsh-fs-index', text }] }` 作为首轮消息快照下发（仅当本步已存在真实用户/代理唤醒消息时附带，避免把空步骤撑成非空触发无效请求；并按会话去重，不重复注入）。
3. **`worktree` 主仓根锚点修复**（`packages/acp-workbench/lib/delegation.js` L160–183）：
   - 将 L162 的 `git rev-parse --show-toplevel` 改为先求 `git rev-parse --git-common-dir`，经 `path.resolve(cwd, commonDir)` 取父目录得到 `<mainRepoRoot>`（非 Git 目录回退为 `cwd`），确保嵌套 worktree 与 `isolation: "worktree"` 子代理的 `<mainRepoRoot>/.dsh/shared/` 均锚定同一主仓。
4. **MCP Resources（可选非阻塞项）**：
   - `packages/acp-workbench/lib/mcp-bridge.js` L250–273 可在后续阶段可选补齐 `resources/list` 与 `resources/read`（`lib/pi-bridge-extension.mjs` L9–11 已放行资源只读工具），但**不作为 DSH-FS v1 交付前置依赖**。

---

## 6. 核心目录 `_SCHEMA.md` 规范（对齐现网全部字段）

以下 `_SCHEMA.md` 由各插件启动时写入对应目录（内容 SHA-256 未变时跳过写入），受 `dsh-fs` 写入守卫保护禁止 Agent 篡改。

### 6.1 `~/.dsh/fs/board/_SCHEMA.md`

```markdown
# board/_SCHEMA.md (read-only)

Layout:
- `schema/projects.yaml` [rw] - projects: `{ id, key (^[A-Z][A-Z0-9_]{1,11}$), name, color, cwd, nextNumber, version }`
- `schema/stages.yaml` [rw] - global (`projectId: null`) & per-project stages: `{ id, projectId, name, category (unstarted|started|completed|cancelled), color, position, collapsedByDefault, version }`
- `schema/labels.yaml` [rw] - global & per-project labels: `{ id, projectId, name, color, version }`
- `schema/settings.yaml` [rw] - `{ autoMoveToReviewOnTurnEnd: boolean }`
- `schema/assets.json` [ro] - image attachment metadata registry (`ctx.attachments`, max 400)
- `tasks/<KEY>-<N>.md` [rw] - one task per file (YAML frontmatter + Markdown spec; inline images reference `/task-board/asset?id=<attachmentId>`)
- `tasks/<KEY>-<N>.notes.jsonl` [rw] - notes (max 20/task; editable/deletable by `id`): `{"id":"nte_...","ts":...,"author":"agent","sessionId":"...","body":"..."}`
- `tasks/new-<slug>.md` [create-only] - omit `rev`, `uid`, `id`; host allocates `nextNumber` and assigns canonical `<KEY>-<N>.md`
- `tasks/_created.jsonl` [ro] - recent draft-to-canonical rename records (max 200)
- `sessions/<sessionId>.json` [rw] - `{ "activeTaskId": "tsk_...", "updatedAt": 1765159000000 }` (max 400 sessions)
- Read-only live session runtime lives at `~/.dsh/ro/board/runtime.json`

Task file template (keep key order; omit null optional fields):
```markdown
---
rev: 1
uid: tsk_01j9x7k2
id: PROJ-12
project: prj_proj
title: Short imperative title
stage: stg_in_progress
priority: medium
position: 1000
labels: [lbl_backend, lbl_sync]
parent: tsk_01j9x700
dueAt: 2026-12-20
primarySessionId: s_91c
sessionIds: [s_91c]
links:
  - id: lnk_01
    kind: memorial
    ref: mem_04
    subtype: doc
    title: Rollout brief
    addedAt: 1765159000000
createdAt: 1765150000000
updatedAt: 1765159000000
---

Markdown specification here.
```

Rules:
- `priority`: `urgent | high | medium | low | none`.
- `stage`: stage ID or exact stage name within the task's project/global stages (`category` is one of `unstarted | started | completed | cancelled`; there is no `backlog` category).
- `uid` is immutable; changing `project` or renaming a project `key` causes the host to rename `<KEY>-<N>.md` while keeping `uid`, `parent`, `sessionIds`, and `assets` intact.
- `links[].kind`: `memorial | canvas | file` (`subtype`: `doc | board` only when `kind: memorial`; relative `file` links include `cwd`).
- Keep `rev` intact on edits; host increments it on accept.
- Close/cancel tasks by moving `stage` to a `completed` or `cancelled` category stage; do not `rm` task files.
- Validation errors: sync tools fail with `DSH_FS_ERROR <json>` (containing `allowed`); external CLIs inspect `tasks/<KEY>-<N>.error.json` or `*.conflict.md`.
```

### 6.2 `~/.dsh/fs/memorials/_SCHEMA.md`

```markdown
# memorials/_SCHEMA.md (read-only)

Layout (Host-global inbox; supports sessions with or without a Git workspace):
- `_index.yaml` [rw] - global inbox ordering and pin flags (`items: [{ id, pinned, sortOrder }]`, max 160 memorials)
- `<memId>/brief.md` [rw] - current revision Markdown + YAML frontmatter (authoritative doc)
- `<memId>/board.json` [rw] - spatial board (`dsh-board/v1`, max 240 nodes, max 384 KiB; mirrored to `<workspacePath>/.dsh/boards/` when `workspacePath` is set)
- `<memId>/annotations.jsonl` [ro] - user doc annotations (max 80; `shortId`, `observedVersion`, `targetId`, `quote`, `imageAnchor`, `intent`, `shape`, `state`, `enabled`)
- `<memId>/decision.json` [ro] - user selections `{ "pickedOptions": { "<sectionId>": ["opt_..."] }, "updatedAt": ... }`
- `<memId>/revisions/v<N>.md` [ro] - immutable snapshots (max 6 retained; preserves `author`, `baseVersion`, `capturedAt`, `addressedAnnotations`)
- `new-<slug>/brief.md` [create-only] - omit `rev`, `id`, `version`; host assigns `<memId>`
- Read-only global settings mirror lives at `~/.dsh/ro/config/memorial.yaml`

`brief.md` template (keep key order; do NOT repeat `# <title>` on first body line):
```markdown
---
rev: 1
id: mem_19
kind: doc
version: 1
baseVersion: 0
author: agent
sessionId: s_91c
sessionTitle: Investigate Stripe retry storm
workspacePath: /Users/me/work/order-service
title: Clear outcome-focused brief title
conclusion: One-line bottom line for inbox sidebar
summary:
  impact: Prevents webhook queue saturation under 5x traffic spikes
  unverified: Staging replay benchmark pending
  decisionPrompt: Choose default DLQ retention window
reviewStatus: needs-decision
addressedAnnotationIds: []
attachments:
  - kind: image
    label: Latency chart
    path: .dsh/memorial-assets/latency.png
decisions:
  - id: sec_retry
    title: Choose retry strategy
    prompt: Pick default DLQ retention window
    multiSelect: false
    options:
      - id: opt_7d
        title: 7 days
        description: Balanced storage and audit window
        recommended: true
      - id: opt_30d
        title: 30 days
        description: Extended compliance retention
createdAt: 1765150000000
updatedAt: 1765159000000
---

> One- or two-sentence global takeaway across the entire session.

## 全局背景与核心目标
...
```

Rules:
- `kind`: `doc | board`. `reviewStatus`: `needs-decision | unread | done`.
- `attachments[]` (max 24): `kind` is `file | image | plan | canvas | diff` (`plan` carries `inlineContent`, `diff` carries `seq`/`turn`/`fileCount`).
- Before authoring a new brief or major revision, load the `dsh-memorial` skill for structure and tone.
- When handling `<memorial-feedback mode="ask-only">`, reply in chat only and do NOT edit files.
- When addressing `<memorial-feedback mode="revise">`, edit `brief.md` in place (preserving `rev`) and list resolved annotation IDs in `addressedAnnotationIds`.
- For spatial boards (`surface="board"`), edit nodes by stable `id` in `board.json` (preserve `expectedBoardUpdatedAt` / `rev` and user marks/positions).
```

### 6.3 `~/.dsh/fs/roles/_SCHEMA.md`

```markdown
# roles/_SCHEMA.md (read-only)

Layout:
- `_order.yaml` [rw] - ordered list of role IDs matching sidebar display order
- `<roleId>/ROLE.md` [rw] - role metadata + system prompt body (`roleId`: `^[a-z0-9][a-z0-9_-]{0,63}$`, max 100 roles, body max 40,000 chars)
- `<roleId>/skills/<skillName>/SKILL.md` [rw] - role-scoped inline skill (`skillName`: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, max 64 chars, max 20/role, body max 60,000 chars)
- `sessions/<sessionId>.json` [rw] - `{ "roleId": "payment-auditor", "at": 1765159000000 }` (null or missing clears selection; host prunes oldest beyond 2,000 sessions)

`ROLE.md` template:
```markdown
---
rev: 1
id: payment-auditor
name: Payment Auditor
icon: "🔍"
description: Reviews payment flows for idempotency, race conditions, and ledger integrity.
builtin: false
localSkills: [security-review]
updatedAt: 1765159000000
---

System prompt instructions in Markdown.
```

`SKILL.md` template:
```markdown
---
name: idempotency
description: One-line routing description (max 500 chars).
whenToUse: Optional extra routing guidance (max 500 chars).
---

Full skill instructions in Markdown.
```

Rules:
- Field limits: `name <= 60` chars, `icon <= 8` chars, `description <= 300` chars, `localSkills <= 20` items.
- Inline skill names (`skills/<skillName>/`) and `localSkills` MUST NOT share the same name within a role.
- `builtin: true` marks built-in roles (`code-reviewer`, `architect`, `debugger`, `tech-writer`) so Web UI `reset` / `restore_builtins` keep working.
```

### 6.4 `~/.dsh/fs/snippets/_SCHEMA.md`

```markdown
# snippets/_SCHEMA.md (read-only)

Layout:
- `_meta.yaml` [rw] - `{ sampleHidden: boolean, order: ["<safeId>", ...] }`
- `<safeId>.md` [rw] - prompt shortcut item (`safeId`: `^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$`, max 200 items, body max 16,000 chars / 256 KiB)

Snippet template:
```markdown
---
rev: 1
id: pr-review-checklist
title: PR Review Checklist
pinnedAt: 1765159000000
usedAt: 1765159500000
---

Full prompt shortcut body in Markdown or plain text.
```

Rules:
- `title <= 120` chars; `pinnedAt` and `usedAt` are epoch milliseconds or `0` (drives Pinned / Recent / Mine grouping in UI).
- Legacy IDs containing path separators or unsafe characters are mapped deterministically to a safe filename while preserving logical `id` in frontmatter.
```

### 6.5 `<cwd>/.dsh/canvases/_SCHEMA.md`

```markdown
# canvases/_SCHEMA.md (read-only)

Layout:
- `<any-subdir-up-to-depth-4>/<slug>.canvas.{tsx,html,svg}` [rw] - canvas source (default under `.dsh/canvases/`, max 50 canvases)
- `.meta/.gitignore` [ro] - contains `*` so local state/diagnostics/revisions never pollute `git status`
- `.meta/index.json` [ro] - maps relative canvas path (with extension) to its collision-free `<key>` directory
- `.meta/<key>/state.json` [ro] - persisted interactive `useCanvasState` values (`{ path, values, updatedAt }`, max 200 keys / 256 KiB)
- `.meta/<key>/diagnostics.json` [ro] - latest policy + TS check (`{ ok, kind, errorCount, diagnostics, summary, compiledAt }`)
- `.meta/<key>/revisions/` [ro] - revision snapshots (max 25 per canvas, max 120 canvases tracked)

Rules:
- Prefer targeted `edit` over full-file `write` on existing canvases.
- After editing a `.canvas.tsx` file via `pi-tools`, host compiles synchronously on `commitWrite` and refreshes `.meta/<key>/diagnostics.json`; look up `<key>` in `.meta/index.json` and confirm `ok: true` and `errorCount: 0`.
- For dry-run checks without modifying disk, call `tools.canvas_check({ source })` inside `codemode`.
- Load the `canvas` skill before creating a new React Canvas.
```

### 6.6 `~/.dsh/fs/prefs/_SCHEMA.md`

```markdown
# prefs/_SCHEMA.md (read-only)

One plugin per file (never shared across plugins):
- `model-favorites.yaml` [rw, owner: dsh-model-favorites] - `{ favorites: [{ provider, model }] }` (max 200)
- `session-groups.yaml` [rw, owner: dsh-session-groups] - `{ groups: [{ id, name (<=80), sessionIds, pinned }] }` (max 200 groups)
- `cheat-sheet.yaml` [rw, owner: dsh-cheat-sheet] - `{ pinned: ["skill-a", "skill-b"] }`

Read-only mirrors (managed via Web UI / profile configEditor / dedicated tools, never edit on disk):
- `~/.dsh/ro/prefs/cheat-sheet-usage.json` - `{ counts, manualCounts, manualBackfilled }`
- `~/.dsh/ro/config/{service-tiers,model-efforts,title-model}.yaml`
```

### 6.7 `~/.dsh/fs/paseo/_SCHEMA.md`

```markdown
# paseo/_SCHEMA.md (read-only)

GitOps workflow (edit locally under `~/.dsh/fs/paseo/`, sync remotely via `paseo_sync` - never paste up to 1 MB YAML into tool arguments):
- `triggers/<name>.yaml` [rw] - local working copy of remote trigger YAML (keep top `# revisionId: <uuid>` header)
- `projects/<slug>/.paseo/...` [rw] - legacy config bundle (1-100 files, <=1,000,000 chars/file)
- Read-only remote snapshots live at `~/.dsh/ro/paseo/status.json` and `~/.dsh/ro/paseo/runs/<runId>/journal.jsonl`
- Local daemon pairing, local runs, and local events remain in `paseo_hub` storageDomain.

Actions via `paseo_sync`:
- `status` / `check`: refresh remote org/project/resource status into `~/.dsh/ro/paseo/status.json`
- `pull { target?, projectSlug?, trigger?, runId? }`: fetch remote trigger/bundle/journal to local files
- `validate { path }`: dry-run remote validation against local file or `.paseo/` directory
- `apply { path }`: install remote trigger/config using `expectedRevisionId` (requires `toolWrites: true` AND explicit `tools/pre-execute` approval card)
- `dispatch { projectSlug, trigger, actor, deliveryKey, expectedVersionId?, input }`: idempotent manual run
- `rotate-webhook-secret { projectSlug, trigger }`: rotate remote secret (requires `toolWrites: true` AND explicit approval card)
```

---

## 7. 四层渐进式运行时提示词架构与模板

按「稳定度 × 频率」分四层注入，避免把 Tool Schema 膨胀转化为 System Prompt 膨胀：

| 层级 | 注入位置 | Token 预算 | 前缀缓存影响 | ACP 兼容方式 |
| --- | --- | --- | --- | --- |
| **L0 静态路由表** | `pi`：`ctx.systemPrompt.context`（`order: 214`） | ~200–280 | 仅当 `runtime-context` 其它节未变时 100% 稳定（条目按字母序，无时间/计数） | 首轮有真实消息时通过 `agent/pre-step` 注入一次 `user` `snapshot`（`kind: 'dsh-fs'`） |
| **L1 增量指针** | `agent/pre-step`（沿用各插件自身 `fingerprint` 与事件契约） | ~40–100 | 仅状态变化或提及命中时追加 | 原生转发非 `runtime-context` 的 `user` 消息 |
| **L2 `_SCHEMA.md`** | 各目录只读受护文件 | ~300–550 / 插件 | 零常驻，按需 `read` | 同路径直读，受 `ReadTracker` 去重 |
| **L3 `SKILL.md`** | 保留 `dsh-memorial` / `canvas` Skill | 按需加载 | 零常驻 | 仅管写作与设计规范，并同步更新工具名指引 |

### 7.1 L0 静态路由模板（按已挂载区域字母序生成，绝对路径由宿主展开）

```markdown
<dsh-fs>
DSH host state is exposed as local files under resolved absolute roots:
- Global writable (cross-session): {{GLOBAL_RW_ROOT}}
- Global read-only projections (host-authoritative): {{GLOBAL_RO_ROOT}}
- Project shared (main repo, shared across worktrees): {{PROJECT_SHARED_ROOT}}
- Session scratch (writable): {{RUN_SCRATCH_ROOT}}
- Session read-only views: {{RUN_VIEW_ROOT}}

Mounted areas (read `<dir>/_SCHEMA.md` BEFORE your first write to a writable area):
{{MOUNT_LINES_SORTED_ALPHABETICALLY}}

Contracts:
1. Read `<dir>/_SCHEMA.md` once before creating or editing files inside a writable area.
2. Never edit files under `{{GLOBAL_RO_ROOT}}`, `{{RUN_VIEW_ROOT}}`, `_SCHEMA.md`, `*.error.json`, or `*.conflict.md`.
3. Keep existing `rev` intact when editing frontmatter; the host increments it on accept.
4. Prefer targeted edits over full-file rewrites. Create new numbered records as `new-<slug>.md`; the host assigns the canonical ID.
5. After writing via external tools without sync validation, check `<stem>.error.json` (or `.meta/<key>/diagnostics.json` via `.meta/index.json` for canvases). If `*.conflict.md` appears, merge against the latest `rev`.
6. Use files for reading state, searching, and structured edits. Keep dedicated tools for side effects, blocking actions, and profile-scoped bridges (spawning/steering/interrupting agents, asking the user, plan approval, web search, image generation, Paseo sync/dispatch, adding writable project roots, switching Git branches, canvas dry-run check, title-model/message-actions).
</dsh-fs>
```

原生 `pi-tools` 预设专属增补（仅在 `pi` 预设注入，外部 ACP CLI 不注入）：

```markdown
In `codemode`, batch multi-file reads/edits with `Promise.allSettled`, filter large `.jsonl` files inside the script before returning summaries, and save large intermediate values (>16 KB) under `{{RUN_SCRATCH_ROOT}}/<key>.json` instead of `store()`. Sync validation rejects invalid writes by throwing an Error containing a single-line `DSH_FS_ERROR <json>` envelope with `allowed` values that you can parse in `try/catch` and fix in the same script.
```

### 7.2 L1 `agent/pre-step` 指针契约与内联阈值

**关键约束（不破坏现网消费生命周期）**：
- `annotations` 与 `memorial` 的消费/标 `sent` 逻辑依赖现网 `source.kind`（`'annotations'` / `'memorial'`）、`form: 'notice'`、`annotationIds` 与 `firstUserIndex` 前置插入，**不得强行合并为单一 `source.kind = 'dsh-fs-pointers'`**。
- **1,024 字节内联阈值**：
  - `annotations`：在 `pre-step` 中先执行 `annotateOutdatedItems()`，再写出不可变批次文件 `<run>/view/annotations/turn-<turn>-<batchId>.jsonl`。序列化总长 `<= 1024` 字节时直接内联原文；超过时注入指向该不可变批次文件的指针，确保 `session/event` 标记 `consumed` 刷新 `pending.jsonl` 时**绝不会清空 Agent 即将读取的文件**。
  - `memorial`：手动 `POST /memorial/dispatch`（携带视觉截图、`extraNote`、`selectedNodeIds` 与白板空间重叠锚点）保留现有派发消息与图片附件；文本超 1,024 字节时正文可精简为指向 `~/.dsh/fs/memorials/<memId>/annotations.jsonl` 与 `brief.md` 的指针，仍保留图片块与 `source.kind = 'memorial'`。
  - `task-board`：沿用 `fingerprint` 去重，指针同时覆盖 `<active-task>` 与当前用户消息命中的 `<mentioned-tasks>`（最多 5 条）。
  - `github-panel`：仅在命中提及且缓存有效时注入指针（`overview.json` / `prs/<n>/checks.json` 缺失时提示 Agent 可按需走 `gh` CLI）。

示例（`task-board` + `annotations` 超过阈值时的独立消息片段）：

```xml
<dsh-task-pointers rev="21">
  <active-task uid="tsk_01j9x7k2" id="PAY-42" stage="stg_in_progress" priority="urgent" rev="6" path="/Users/me/.dsh/fs/board/tasks/PAY-42.md">Fix Stripe webhook timeout retry storm</active-task>
  <mentioned-task uid="tsk_01j9x700" id="PAY-40" stage="stg_review" priority="high" rev="3" path="/Users/me/.dsh/fs/board/tasks/PAY-40.md">Audit idempotency key TTL</mentioned-task>
</dsh-task-pointers>
```

```xml
<annotations pending="3" intents="fix:2,question:1" batch="turn-4-b91a" path="/Users/me/.dsh/run/s_91c/view/annotations/turn-4-b91a.jsonl" />
```

---

## 8. 端到端业务验收场景（真实可跑通蓝本）

以 `order-service` 的 **Stripe Webhook 超时重试风暴（`PAY-42` / PR `#187`）** 为集成蓝本，验证跨插件文件协作（目标估算：约 3 轮主 Agent 推理，待上线后实测记录真实轮次与 token 对比）：

1. **Step 1（第 1 次 `codemode`）**：
   - `Promise.allSettled` 并行读取 `~/.dsh/fs/board/tasks/PAY-42.md`、`<run>/view/annotations/turn-1-a1c2.jsonl`、`<run>/view/side-chat/thread.md`、`~/.dsh/fs/memorials/mem_19/annotations.jsonl`、`~/.dsh/fs/roles/payment-auditor/skills/idempotency/SKILL.md` 及 `<run>/view/github/prs/187/checks.json`（若冷会话未缓存则顺手 `bash` 调 `gh pr checks 187`）；脚本内聚合后写入 `<run>/scratch/pay-42-briefing.json`。
   - 调用 `grok_search`（结果落盘 `<run>/view/search-cache/`）。
   - 并行 `spawn_agent` 派发 `claude-code`（`isolation: "worktree"` 实现修复）与另一审阅子代理，要求二者读取 `<run>/scratch/pay-42-briefing.json` 并将结论写入 `<mainRepoRoot>/.dsh/shared/pay-42/`。
2. **Step 2（子代理完成后，第 2 次 `codemode`）**：
   - 并行读取 `<mainRepoRoot>/.dsh/shared/pay-42/*.md` 与 `~/.dsh/ro/logs/auto-review/<sid>.jsonl`。
   - `edit` 更新 `<cwd>/.dsh/canvases/webhook-latency.canvas.tsx`，经 `.meta/index.json` 定位 `<key>/diagnostics.json` 确认 `errorCount === 0`。
   - 校验自修闭环：故意将 `PAY-42.md` 的 `stage` 设为无效值，触发 `pi-tools` 同步拒绝并抛含 `DSH_FS_ERROR {...,"allowed":[...]}` 的 Error，在同一 `codemode` 脚本 `try/catch` 中解析 `allowed` 并重试成功。
   - `Promise.allSettled` 并行更新 `~/.dsh/fs/memorials/mem_19/brief.md`（保留 `rev`，自动生成 `revisions/v2.md`）、写入 `tasks/new-dlq-replay-cli.md` 与 `tasks/new-pg-lock-bench.md`（同步返回 `DSH_FS_COMMIT` 含 `PAY-43`/`PAY-44`）、编辑 `PAY-42.notes.jsonl`、局部 `edit` `~/.dsh/fs/paseo/triggers/pay-webhook-alert.yaml` 并调用 `paseo_sync({ action: 'validate', path })`。
3. **Step 3（受控副作用）**：
   - 调用 `paseo_sync({ action: 'apply', path })` 触发显式 `tools/pre-execute` 审批卡，`bark-notify` 按权威配置推送并将脱敏记录追加到 `~/.dsh/ro/logs/bark-notify.jsonl`；确认后主聊天输出简短结论与 `mem_19 v2` 入口。

---

## 9. 分阶段实施路线与验收标准

按阶段独立交付、独立验证、独立回滚，每个阶段结束必须通过第 9.1 节验证门禁。

### Phase 0：基础总线、沙箱可写根管理、`pi-tools` 校验钩子与只读防线

- **改动文件**：
  - `packages/pi-tools/lib/dsh-fs.js`（新建，零依赖：`Symbol.for('dsh-plugins.dsh-fs.bus.v1')` 总线、5 个根路径解析、`assertRealpathWithin` + NUL/ID 校验、原子写 + SHA-256 回声抑制、`~/.dsh/ro/mounts.json` 写出、`SandboxGrantManager` 逐目录注册 `sandboxPolicy.registerWritableRoot`、根级 `tools/pre-execute` 只读根防护与共享 `GET /dsh-fs/events` 失效流）
  - `packages/pi-tools/lib/index.js`（在根级 `presentationOnly` 分支启动总线守护、沙箱授权管理、根级 `tools/pre-execute` 只读保护与会话归档清理 `workspace/session-archived`；在 `preset-pi` 内同时包装 `operations.write.writeFile` 与 `operations.edit.writeFile` 接入 `validateWrite`/`commitWrite`、`DSH_FS_ERROR`/`DSH_FS_COMMIT` 文本信封与 `canonicalPath` 回传；注册 L0 `ctx.systemPrompt.context({ name: 'dsh-fs:index', order: 214 })` 与 3 行 `codemode` 增补；不修改 Pi `write` Schema，不加 `outputSchema`）
  - `packages/auto-review-model/lib/index.js`（扩展 `ruleAllows()` 的 `within` 检查，对 `READ_ONLY_TOOLS` 额外放行规范化后的 `~/.dsh/fs/`、`~/.dsh/ro/`、`~/.dsh/run/<sid>/`、`<mainRepoRoot>/.dsh/`，避免读 DSH-FS 退回 LLM 审查）
  - `packages/pi-tools/lib/defaults.js`（启动与变更时单向只读导出 `~/.dsh/ro/config/pi-tools-defaults.json`）
  - `packages/pi-tools/test/`（新增测试：同步校验拒写磁盘不变、`DSH_FS_ERROR` 在 `codemode` `try/catch` 可捕获解析、`canonicalPath` 与 `readTracker.invalidate` 一致、默认 `workspace-write` 下跨目录写入 `~/.dsh/fs/<rw>` 与 `<run>/scratch` 成功而写 `~/.dsh/ro/` 与 `<run>/view/` 被双重拦截、`preset-pi` 挂载零服务泄漏）
- **验收标准**：
  - `preset-pi` 正常挂载，无 `Preset services require isolate realms` 报错。
  - 默认 `workspace-write` 模式下，原生 `pi-tools` 可写已注册 RW 根与 `<run>/scratch/`，写 `~/.dsh/ro/` 或 `<run>/view/` 被同步拦截且磁盘零改动。
  - `auto-review-model` 在 `enforce` 模式下读取 DSH-FS 路径直接快速放行，不触发 LLM 调用。
  - L0 提示词无动态时间戳或计数；`moejs` Go 二进制零改动。

### Phase 1：低风险快赢与核心内容域（`canvas`、`memorial`、`roles`、`prompt-shortcut`）

- **改动范围**：
  - `packages/canvas`：在 `<cwd>/.dsh/canvases/.meta/` 写入 `.gitignore`（`*`）、`index.json` 与按碰撞无关 `<key>` 组织的 `state.json`/`diagnostics.json`/`revisions/`；写入 `_SCHEMA.md` 并注册总线；在 `commitWrite` 同步触发编译（解决无浏览器 SSE 时 `diagnostics.json` 不更新问题）；保留 `canvas_check` 供无落盘 dry-run。
  - `packages/memorial`：将主存储迁至 Host 全局域 `~/.dsh/fs/memorials/`（含 `_index.yaml`、`<memId>/{brief.md,board.json,annotations.jsonl,decision.json,revisions/}` 与 `new-<slug>/brief.md`），兼容 `workspacePath: null`、多 `decision` 块、`attachments`（5 类）、`revisions`（上限 6 版）与既有 `.dsh/boards/` 镜像；`settings` 保持宿主权威并单向镜像到 `~/.dsh/ro/config/memorial.yaml`；保留既有 `<memorial-feedback>` 视觉派发与 `source.kind = 'memorial'`；接入 `.migrated.json` 自动迁移；更新 `dsh-memorial` Skill；前端接入工具卡片路径刷新与共享 `/dsh-fs/events` 订阅。
  - `packages/roles`：落盘至 `~/.dsh/fs/roles/`（`_order.yaml`、`<roleId>/ROLE.md` 含 `builtin`/`updatedAt`、`skills/*/SKILL.md`、`sessions/<sid>.json` 含 `at`），保留激活角色内存缓存以兼容同步 `systemPrompt.section`；补齐字段长度与重名校验；自动迁移并双向 `fs.watch` 同步。
  - `packages/prompt-shortcut`：落盘至 `~/.dsh/fs/snippets/`（`_meta.yaml` 含 `sampleHidden`/`order`、`<safeId>.md` 含 `pinnedAt`/`usedAt` 与路径安全 ID 映射），自动迁移并接入共享 `/dsh-fs/events` 刷新。
- **验收标准**：
  - 单独安装任一上述插件（不装 `pi-tools`）时，Web UI 读写、外部改文件热刷新全部正常。
  - 同时安装 `pi-tools` 时，修改 `memorial` `brief.md` 保留 `rev` 自动生成 `revisions/v2.md` 并递增 `rev`；非法 `reviewStatus` 或重名 `roles` 技能被同步拒写。
  - 无浏览器打开时，编辑 `.canvas.tsx` 仍会立即刷新 `.meta/<key>/diagnostics.json`。
  - 现有 `storageDomain` 旧数据首次启动 100% 无损迁移，且旧域保留未删。

### Phase 2：核心看板、标注与偏好/配置只读镜像

- **改动范围**：
  - `packages/task-board`：将 `task_board` 迁至 `~/.dsh/fs/board/`（完整对齐第 6.1 节，含 `assets.json` 兼容 `a3d5ddc` 图片附件、真实 4 类阶段、`uid` 与项目改名重命名、项目级阶段/标签、`nextNumber`、可编辑 `notes.jsonl`、`sessions/<sid>.json`）+ `~/.dsh/ro/board/runtime.json`；`agent/pre-step` 指针覆盖 `<active-task>` 与 `<mentioned-tasks>`；客户端接入工具卡片路径刷新与共享 `/dsh-fs/events`；顺手修复存量 bug `packages/task-board/lib/index.js:985`（未定义的 `currentState()` -> `await readState()`）。
  - `packages/annotations`：在 `pre-step` 执行 `annotateOutdatedItems()` 并写出不可变批次文件 `<run>/view/annotations/turn-<N>-<batchId>.jsonl`（同时维护观测用 `pending.jsonl` 与 `all.json`）；超 1,024 字节时注入批次文件指针并保留 `source.kind = 'annotations'` 与 `firstUserIndex` 前插。
  - `packages/model-favorites`、`packages/session-groups`、`packages/cheat-sheet`：各自独立文件化到 `~/.dsh/fs/prefs/{model-favorites,session-groups,cheat-sheet}.yaml`（单文件单属主，`cheat-sheet` 用量含 `manualBackfilled` 单向导出至 `~/.dsh/ro/prefs/cheat-sheet-usage.json`）。
  - `packages/title-model`、`packages/service-tier`、`packages/model-reference`、`packages/auto-review-model`、`packages/bark-notify`：保留宿主权威存储（`configEditor` / `storageDomain` / `credentials`），单向导出只读视图至 `~/.dsh/ro/config/` 与 `~/.dsh/ro/logs/`（`bark-notify.jsonl` 为新增脱敏审计日志）。
- **验收标准**：
  - 并发创建 5 个 `tasks/new-*.md` 生成唯一 `<KEY>-<N>.md` 与唯一 `uid`，无撞号，且 `_created.jsonl` 完整记录。
  - 模拟外部 CLI 携带过期 `rev` 写入任务文件时生成 `*.conflict.md` + `*.error.json`，原有效态不丢。
  - `annotations` 超 1,024 字节触发指针注入后，在 `session/event` 标记 `consumed` 之后，Agent 仍能完整读取对应的不可变 `turn-<N>-<batchId>.jsonl`。
  - 尝试写入 `~/.dsh/ro/config/auto-review/*`、`bark-notify.yaml`、`service-tiers.yaml` 全部被拒，且即便人工修改磁盘镜像也不影响运行中策略。

### Phase 3：ACP 兼容、远程控制面、产物 Sidecar 与备份升级

- **改动范围**：
  - `packages/acp-workbench`：`native.js` 两处 `connect()` 预先 `mkdir` 并传入 `additionalDirectories`（按引擎能力分级处理，不破坏不支持该能力的 CLI）；`native.js` 首轮有真实消息时通过 `agent/pre-step` 注入 L0 `user` `snapshot`；单向只读导出 `~/.dsh/ro/acp/` 与 `<run>/view/agents/`；修复 `delegation.js` L162 使用 `--git-common-dir` 锚定 `<mainRepoRoot>`。
  - `packages/github-panel`：落地跨会话仓库级只读缓存 `~/.dsh/ro/github/<host>/<owner>/<repo>/{index.json,overview.json,prs/<n>/{detail.md,checks.json},issues/<n>/detail.md}`（含 `fetchedAt` 新鲜度元信息、过期保留不删、每仓库 LRU 100 PR + 100 Issue）与会话私有视图 `<run>/view/github/{repo,links,mentions}.json`；扩展 GraphQL 拉取 PR/Issue 完整正文、评论与文件概览；新增极简只读 `github_fetch` 工具（`codemode`）与面板/`pre-step`/手动关联四路统一写入同一缓存。
  - `packages/paseo-hub`：落地 `~/.dsh/fs/paseo/` 本地副本、`~/.dsh/ro/paseo/` 状态与日志，收敛为完整 `paseo_sync`（保留 `status`/`check`/`pull`/`validate`/`apply`/`dispatch` 含 `expectedVersionId` / `rotate-webhook-secret`），为 `apply` 与 `rotate-webhook-secret` 新增显式 `tools/pre-execute` 审批卡，保留 `paseo_hub` storageDomain 存 daemon 与本地记录。
  - `packages/web-access` / `image-gen` / `side-chat` / `message-actions` / `workspace-manager`：按第 4 节路径补齐只读视图与 sidecar（`image-gen` 沿用 `<cwd>/<outputDir>`，`side-chat` 用 `thread.md`，`message-actions` 用 `<msgId>-<hash8>.md`）。
  - `packages/config-backup`：保留原 4 类资产并新增第 5 类 `~/.dsh/fs/` 白名单打包还原（过滤运行态/会话态/冲突文件、按已装插件过滤、`$HOME` 归一化、旧 `storageDomain` 去重与 v1 备份还原兼容）。
- **验收标准**：
  - 在 `acp-workbench` 启动支持与不支持 `systemPromptAppend` 的 ACP 引擎（如 Claude Code 与 Pi RPC），均在首轮收到 L0 路由且空步骤不误触发请求。
  - `isolation: "worktree"` 子代理写入 `<mainRepoRoot>/.dsh/shared/` 后主会话立即可读。
  - `paseo_sync apply` 在任意权限模式下均弹出审批卡；第 8 节端到端蓝本跑通并实测记录轮次与 token 变化。

### Phase 4：旧工具软退役与文档同步

- **Pi 预设软退役（`packages/pi-tools/cordis.patch.yml`）**：
  - 从 `globalTools` 移除 `list_providers` 与 `read_agent_result`（若确认查询完全走文件；否则保留降级选项）。
  - 将 `board_read`、`board_write`、`memorial_submit`、`memorial_read`、`memorial_board`、`roles`、`canvas_write`、`canvas_state`、`session_groups`、`model_favorites`、`cheat_sheet` 同时加入 **`optInTools` 与 `codemodeTools`**（防止用户手动开启时绕过 `globalExposure: codemode` 反向泄漏到顶层工具声明）。
  - 保留 `canvas_check`、`title_model`、`message_actions`、`paseo_sync` 等工具在 `codemode`。
- **ACP 桥接同步（`packages/acp-workbench/lib/mcp-bridge.js` & `delegation.js`）**：
  - 增加与 `optInTools` 对齐的可配置退役过滤清单（不再通过 `dsh_tools` / 虚拟 `memorial` 服务器默认暴露已退役 CRUD 工具），并更新 `buildHostBridgePrompt` 文案引导优先读写 DSH-FS 文件。
- **文档与 README 修正**：
  - 同步修正 `README.md` 与 `README.zh.md` 首句插件数（40 -> 39）以及 `git-changes`/`side-chat` 类型标签与 `storageDomain` 清单，更新 `apps/docs` 并跑 `pnpm run docs:typecheck`。
- **工具行展示优化（`pi-tools` 与 `tool-lens`）**：
  - `packages/pi-tools/src/client.js`：将 26 类 DSH-FS 路径前缀折叠为中英语义标签（完整路径保留在 Tooltip 与 Inspect），并清洗 `DSH_FS_COMMIT` / `DSH_FS_ERROR` 机读信封为可读徽章与错误提示。
  - `packages/tool-lens/src/client.js`：为 `github_fetch` 与 `paseo_sync` 补齐 24px 单行 `DisclosureRow` 视图与打开本地文件快捷按钮，并为命中看板、奏折、画布的文件工具行恢复直达面板/画布标签页的快捷入口。

### 9.1 每阶段必跑验证命令

```bash
node scripts/verify-changed.mjs --pkg <name>  # 凡修改了 packages/<name>/src/client*.js 时必跑
pnpm run build:clients                        # 通用客户端重建（特殊包按 CONTRIBUTING.md 跑 --filter build）
pnpm run check                                # build:clients:check + oxlint(--deny-warnings) + validate.mjs + node:test
pnpm run pack:dry                             # 验证单包打包无缺失或跨包引用
pnpm run docs:typecheck                       # 若改动 apps/docs
```

---

## 10. 可直接发给编码 Agent 的启动提示词

```text
请先完整阅读仓库根目录 AGENTS.md、packages/AGENTS.md、CONTRIBUTING.md，以及 docs/dsh-fs-implementation-spec.md。

本次任务只实现 Phase 0 + Phase 1（不要提前改动 Phase 2/3/4 插件）：
1. Phase 0：
   - 在 packages/pi-tools/lib/dsh-fs.js 实现进程级 Symbol.for('dsh-plugins.dsh-fs.bus.v1') 总线（不要在 preset-pi 内 ctx.provide 服务）、5 个物理隔离根解析（~/.dsh/fs 可写 vs ~/.dsh/ro 与 <run>/view 只读）、原子写 + SHA-256 回声抑制、~/.dsh/ro/mounts.json、基于 ctx.inject(['sandboxPolicy']) 的逐目录 SandboxGrantManager、根级 tools/pre-execute 只读根防线与共享 GET /dsh-fs/events。
   - 在 packages/pi-tools/lib/index.js 同时包装 operations.write.writeFile 与 operations.edit.writeFile，接入 validateWrite/commitWrite、DSH_FS_ERROR/DSH_FS_COMMIT 文本信封与 canonicalPath 回传（不修改 Pi write Schema，不加 outputSchema，不改 Go moejs 二进制）；注册 L0 context（order: 214）与 codemode 增补；单向导出 pi-tools-defaults.json 至 ~/.dsh/ro/config/。
   - 扩展 packages/auto-review-model/lib/index.js 的 ruleAllows() 放行规范化后的 DSH-FS 只读根。
2. Phase 1：
   - 按第 6 节最新 schema 改造 canvas（.meta/.gitignore + index.json + 碰撞无关 <key> + commitWrite 同步编译，保留 canvas_check）、memorial（迁至全局 ~/.dsh/fs/memorials/ 兼容 workspacePath: null + 多决策块 + 既有派发与 .dsh/boards/ 镜像 + settings 单向只读镜像）、roles（~/.dsh/fs/roles/ 含 _order.yaml/builtin/at + 激活角色内存缓存）与 prompt-shortcut（~/.dsh/fs/snippets/ 含 _SCHEMA.md/_meta.yaml/安全 ID 映射）。

严格约束：
- 保持单插件独立可装，禁止任何跨包依赖或导入。
- 遵守全部 Oxlint 规则（特别注意 dsh/no-comments、dsh/no-suppression-comments、dsh/no-server-hot-sync-fs、dsh/require-declared-inject、dsh/safe-storage-domain-open、dsh/no-new-always-on-observers）。
- 旧 storageDomain 迁移后保留不删；改动任何 src/client*.js 后跑 node scripts/verify-changed.mjs --pkg <name>。
- 最终必须通过 pnpm run check、受影响包 node --test 与 pnpm run pack:dry。
- 不要自行重启本机 dsh --profile web；完成后列出改动文件、测试与实测指标，以及需要授权重启的插件清单。

动手前先用 10 行以内确认分步清单和任何新发现的宿主接口差异，再开始实现。
```
