# DSH 任务面板总控 AI（`/chief-of-staff`）架构与交互设计（v3：多总控席位）

- 关联任务：`DP-85`
- 版本记录：
  - `2026-12-10` v1：确立对话优先（Conversation-First）、双轨委派、工作台 Wiki、薄服务 + 独立插件边界。
  - `2026-12-10` v2：吸收 `stablyai/orca` Bots 源码防错机制（注意力分层、`given()` 两段式回执、`NO_REPLY` 静默、换班交接、`tools/pre-execute` 硬拦截、`reply-only` Wiki 整理）。
  - `2026-12-10` v3：泛化为**多总控席位（Named Desks）**架构以彻底隔离无关业务上下文（如 `new-api` 研发与推特运营），并补齐 8 项深度遗漏（重启持久化派发归属、独占项目认领、非代码独立领域、每席位角色/模型与 `focusPrompt`、休眠开关 `paused`、卡死熔断 TTL、错峰夜间自动整理与死会话恢复）。
- 适用仓库：`dsh-plugins`（`packages/task-board` 与 `packages/chief-of-staff`）

## 1. 核心理念与多总控模型

单个全局总控在并发推进毫无关联的领域（例如 `new-api` 研发、`dsh-plugins` 开发、推特内容运营）时会产生上下文污染：Wiki 索引混杂、右侧态势雷达串台、无关动态消耗 token 并打断专注。

因此，本设计将总控抽象为可自由增删的 **多总控席位（Named Desks）**，同时保留「对话优先（Conversation-First）」主交互：

| 决策维度 | v3 定稿方案 | 解决的问题 |
| --- | --- | --- |
| 交互重心 | 对话为主控台，右侧栏做当前席位雷达，顶栏胶囊一键切席位，看板做全景台 | 不往侧栏塞多个入口，也不在看板嵌窄抽屉；90% 操作留在熟悉的全宽对话 |
| 作用域模型 | 灵活三态席位：`projects`（独占绑定 1~N 个看板项目）、`standalone`（零仓库独立领域，如推特）、`all`（全局兜底，承接未认领项目） | 既支持单仓/多仓研发总控，也支持非代码领域独立运转，且消除双总控重复认领同一项目的路由冲突 |
| 强隔离边界 | 每个席位独立拥有 `activeSessionId`、`historySessionIds`、`inbox.jsonl`、`dispatches.json`、`wiki/`、`focusPrompt`、`autoWakePolicy`、`maxDispatchDepth`、`paused` | `new-api` 报错绝不渗入推特总控的雷达、Wiki 或唤醒队列 |
| 共享与私有记忆 | 席位私有事实沉淀在 `desks/<deskId>/wiki/`（Markdown 文件，所有子代理直读）；跨领域个人偏好沉淀在 Nowledge Mem + 共享 `shared-rules.md` | 避免重复交代个人习惯，同时保持各领域工作台 Wiki 纯净 |
| 持久化与容错 | 派发血缘持久化在 `dispatches.json`（启动时回灌 `task-board`）；自动轮次加 10 分钟安全 TTL；删除席位归档 Wiki 不做不可逆删除 | 修复宿主重启丢失派发归属与异常中断永久锁死只读模式的隐患 |
| 夜间整理与巡检 | 每席位独立配置定时任务（夜间 `reply-only` Wiki 整理按席位哈希错峰启动 + 领域巡检），全程支持 `NO_REPLY` 静默与 `tools/pre-execute` 硬拦截 | 不同领域按各自节奏自维护（如研发每周 Lint、推特每日热点巡检），不互相干扰且不刷屏 |

## 2. 系统架构与数据落盘

```mermaid
flowchart LR
  User["用户（主对话顶栏切席位 / 侧栏总控台 / 看板）"]
  CoS["packages/chief-of-staff（多席位路由 + 宿主机护栏）"]
  TB["packages/task-board（薄服务 + deskId 透传 + 运行态事件）"]
  Agents["宿主 dsh_agents / sessionController / schedule / tools/pre-execute"]
  Reg["~/.dsh/fs/board/chief-of-staff/desks.yaml"]
  D1["desks/new-api/（inbox, dispatches, wiki）"]
  D2["desks/twitter/（inbox, dispatches, wiki）"]
  D0["desks/default/（全局兜底席位）"]
  NM["Nowledge Mem"]
  Artifacts["dsh-artifacts（可选）"]

  User --> CoS
  CoS <--> Reg
  CoS <--> D1
  CoS <--> D2
  CoS <--> D0
  CoS -->|"按当前会话解析 deskId 后派发"| TB
  TB -->|"session-state-changed（带 deskId 与 audience）"| CoS
  TB -->|"按项目 cwd 或席位 cwd 创建绑定会话"| Agents
  CoS -->|"席位专属 Retro / 调研子代理 / 错峰夜间整理"| Agents
  CoS -.->|"跨领域个人偏好"| NM
  CoS -.->|"提交决策稿供审阅"| Artifacts
```

`cos_artifact` 通过 `dsh-artifacts` 的 `create` 接口创建 Markdown 决策稿，使用 `memorial` 模板和 `submit: true` 送审。返回 `artifactId`、链接、版本和审阅状态。缺少插件时明确报错，不写本地草稿。指定任务时，关联项为 `{ kind: "artifact", ref: artifactId }`。动作卡 `open_artifact` 和席间邮件 `refs.artifactIds` 只接收裸 ID，按 ID 查询标题，点击后打开 Artifacts 侧栏。

### 2.1 存储布局（DSH-FS 友好，原子写入）

```text
~/.dsh/fs/board/chief-of-staff/
├── desks.yaml                 # 席位注册表：{ defaultDeskId, desks: [...] }
├── shared-rules.md            # 可选：跨席位共享个人红线与协作偏好
├── desks/
│   ├── default/               # 默认全局兜底席位（scope: 'all'）
│   │   ├── inbox.jsonl        # 席位私有事件与 Retro 队列
│   │   ├── dispatches.json    # 持久化派发血缘（重启自动回灌 task-board）
│   │   └── wiki/              # 席位私有工作台 Wiki
│   │       ├── index.md
│   │       ├── decisions/
│   │       ├── subsystems/
│   │       ├── retros/
│   │       └── friction.md
│   ├── new-api/               # 示例：单项目研发总控（scope: 'projects'）
│   └── twitter/               # 示例：独立领域总控（scope: 'standalone'）
└── _archived/                 # 已删除席位的 Wiki 归档快照（防误删）
```

单席位 `Desk` 数据结构：

```yaml
id: "new-api"
name: "new-api 研发总控"
color: "#ca8a04"
scope: "projects"             # "projects" | "standalone" | "all"
projectIds: ["prj_na"]        # projects 模式独占认领的看板项目列表
defaultProjectId: "prj_na"    # cos_dispatch 未传 project 时的默认落点
cwd: "/path/to/new-api"       # 缺省：单项目取 project.cwd，其余取 desks/<id>/
focusPrompt: |                # 可选领域职责与风格（<= 4000 字符，类似 SOUL.md）
  专注 Go 后端架构、上游接口适配与 PR 质量；派发前先核对上游变更。
defaultRoleId: null           # 可选关联 dsh-roles 角色，换班自动继承
defaultModelSelection: null   # 可选：{ provider, model, reasoningEffort? }
defaultWorkerModelSelection: null
skillsHint: ["diagnosing-bugs", "code-review"]
activeSessionId: "session-..."
historySessionIds: []
paused: false                 # 暂停开关：静音唤醒、定时任务与侧栏角标，仍保底记录 inbox
autoWakePolicy: "passive_plus_urgent"
maxDispatchDepth: 1           # 宿主机锁定（1..4），Worker 不可自改
retroCounter: 0
foldSettledDispatched: true
nightlyTidyUp:
  enabled: false
  cron: "0 3 * * 0"           # 支持按席位 ID 哈希自动错峰分钟数
  spreadMinutes: 45
updatedAt: 1796840000000
```

## 3. 事件路由、项目认领与重启容错契约

### 3.1 独占项目认领与事件归属路由

1. **项目独占认领**：同一个 `task-board` 项目最多只能被 **1 个** `scope: 'projects'` 的专职席位认领；UI 在创建/编辑席位时标注已被认领的项目，并支持显式「移交归属」。`scope: 'all'` 的兜底席位自动承接所有未被专职席位认领的项目（不与专职席位争抢事件）。
2. **两级确定性路由**：收到 `task-board/session-state-changed` 或 `task-board/task-completed` 时：
   - **优先按 `deskId` 精准路由**：凡由席位 X 经 `cos_dispatch` 派发的 Worker（携带 `dispatchedBy: 'chief-of-staff'` + `deskId: X`），全部事件、Retro 抽样与换班承接 100% 只归入席位 X。
   - **回退按 `projectId` 归属路由**：用户手动在看板建卡并启动的任务，路由给认领了该 `projectId` 的专职席位；若无专职席位认领，再路由给 `scope: 'all'` 兜底席位。
3. **非代码独立领域（`standalone`，如推特）的派发落地**：
   - 创建席位时可选勾选「自动建专属看板项目」（如自动建 `TW / 推特` 并绑定 `cwd: desks/twitter/`），实现看板独立分栏。
   - 即使不绑任何看板项目，`cos_dispatch` 创建的任务仍带上 `deskId: 'twitter'` 且 Worker `cwd` 固定落在 `desks/twitter/`，不会错落到业务代码仓库里。

### 3.2 重启持久化与自愈护栏（补齐 v2 遗漏）

1. **派发血缘持久化回灌**：每次 `cos_dispatch` 原子写入 `desks/<deskId>/dispatches.json`（保留最近 200 条）。`chief-of-staff` 插件启动并连上 `ctx.taskBoard` 时，调用 `taskBoard.hydrateDispatchedMeta(entries)` 将所有未完结派发恢复进 `task-board` 运行态，确保宿主重启后注意力分层（`coordinator_only` vs `owner`）、`dispatchDepth` 与换班承接全部不丢。
2. **单会话单席位约束**：任一 `sessionId` 同一时刻最多只能作为 **1 个** 席位的 `activeSessionId`。用 `/cos` 把某会话接管到席位 B 时，若该会话原属席位 A，先从席位 A 退位并触发 `systemPrompt` 退休通知，避免双份系统提示词打架。
3. **活跃会话失活自愈**：点击跳转某席位对话前，若其 `activeSessionId` 已被用户在侧栏归档或删除，不跳死会话，而是自动触发一次干净换班（保留原 `historySessionIds`、`wiki/` 与在途 Worker 归属）。
4. **自动轮次安全 TTL（防永久锁死）**：`activeTurnMode` 改为 `{ mode, startedAt, expiresAt }`（默认 `10 分钟` TTL）。即使宿主异常崩溃导致某轮漏发 `turn/end`，超时后自动释放 `auto-relay` / `reply-only` 写锁，避免总控永久无法调工具。
5. **休眠开关（`paused`）**：某席位设为暂停后，停止该席位的自动汇报、夜间整理、定时巡检，且不计入侧栏红点角标；但事件仍安静写入其 `inbox.jsonl`，恢复值班时零丢失。
6. **删除席位安全归档**：删除席位永不删任务卡和历史对话；其 `desks/<id>/wiki/` 自动移入 `_archived/<id>-<ts>/` 保留备份。

## 4. `packages/task-board` 薄底座补充契约

相比 v2，`task-board` 只需增量补充极少契约（总增量约 30 行）：

- `startTaskSession(opts)` 与 `dispatchedMeta` 增加可选字段 `deskId: string | null`。
- `task-board/session-state-changed` 与 `task-board/task-completed` 载荷透传 `deskId`。
- `ctx.taskBoard` 增加 `hydrateDispatchedMeta(list)` 供 `chief-of-staff` 启动时回灌持久化派发记录。
- 客户端 `task-board` 的 `✦ 总控` 与「交给总控处理」调用 `window.__DSH_COS__.openDesk({ projectId })` / `handTaskToCoS({ identifier, taskId, title, projectId })` 时，`chief-of-staff` 按 `projectId` 自动路由到对应专职席位（未认领则回退默认席位）。

## 5. 多席位下的上下文装配、工具隔离与夜间整理

### 5.1 系统提示词组装顺序（优先级前置）

仅当 `sessionId === desk.activeSessionId` 时注入该席位专属提示词，严格按以下顺序排列：

1. **宿主硬规则与工具契约**（实时工具高于记忆、`~~~text ... ~~~` 数据围栏、双轨委派与 `maxDispatchDepth`、三级权限、`NO_REPLY` 协议）。
2. **席位职责与风格（`desk.focusPrompt` + `skillsHint`）**（明确该席位管什么、不管什么、推荐技能与输出风格）。
3. **共享个人约束（可选 `shared-rules.md` 摘要）**。
4. **该席位专属工作台 Wiki 指针（`desks/<deskId>/wiki/index.md`）与内置 Retro / Spec 拆解流程**。

### 5.2 工具按当前会话自动定界（跨席位强隔离）

`cos_overview`、`cos_dispatch`、`cos_steer`、`cos_shift`、`cos_wiki`、`cos_artifact` 在 `tools/pre-execute` 与 `execute` 入口统一由 `resolveDeskBySession(exec.agent.session.id)` 定位当前席位：

- 非任何活跃总控会话调用上述工具 -> 宿主机直接拒绝 `COS_SCOPE_DENIED`。
- 席位 A 的 `cos_wiki` 只能读写 `desks/<A>/wiki/`，物理隔离路径越界。
- 席位 A 的 `cos_overview` 默认仅返回席位 A 作用域内的任务、空转项、inbox、Retro 与 Wiki（`scope: 'all'` 席位可选传 `includeClaimed: true` 窥视全盘统计但不越权写入他人队列）。
- 席位 A 的 `cos_dispatch` 自动注入 `deskId: A`，并优先取 `desk.defaultProjectId`、`desk.cwd`、`desk.defaultWorkerModelSelection`、`desk.defaultRoleId`。
- 席位 A 的 `cos_shift` 仅刷新席位 A 的会话并自动继承 `desk.defaultRoleId` 与 `desk.defaultModelSelection`。

### 5.3 每席位错峰夜间整理（Nightly Tidy-up）与巡检（Look Around）

- **错峰触发**：按席位 `id` 哈希在 `spreadMinutes`（默认 45 分钟）内固定偏移启动分钟，避免多个席位在凌晨整点并发打满模型限流。
- **夜间 Wiki 整理（`reply-only` 模式）**：
  - 宿主机读取该席位 `wiki/index.md`（渲染 `L<n>#<4位哈希>` 锚点）与自上次整理以来的已归档/新变更摘要。
  - 在 `tools/pre-execute` 硬拦截全部工具的 `reply-only` 轮次中生成结构化变更草案。
  - 宿主机逐条校验 `[keep]` 保护、单次删改 `<= 25%`、日期格式与 `rev` 乐观锁后原子落盘；无变化或无需打扰用户时返回 `NO_REPLY`。
- **席位定时巡检（Patrol）**：
  - 按席位独立配置（例如 `new-api` 每 2 小时巡检阻塞任务与空转卡片；`twitter` 每天早 9 点做主题/动态巡检），受 `paused` 开关控制，无须人工拍板时输出 `NO_REPLY` 零刷屏。

## 6. 对话优先的多总控 UI 交互

侧栏始终保持 **1 个「总控 AI」条目**（角标汇总所有未暂停席位的 `ownerAlertCount`），所有多席位切换收敛在自然位置：

| 界面位置 | 宿主槽位 | 多席位交互细节 |
| --- | --- | --- |
| 左侧栏入口 | `sidebar.panellist` + `.trailing` | 保持单个「总控 AI」入口；角标仅统计未暂停席位的 `owner` 阻塞数 |
| 对话顶栏 | `conversation.session.header.actions` | 显示当前席位切换胶囊（如 `• new-api 1! ∨`），点击弹出原生 `Menu` 一键直跳其他席位会话、切换暂停或新建席位；旁放 `换班` 与 `看板` |
| 右侧 Session Panel | `conversation.session.panel.section` | 在任意活跃总控会话里接管右侧栏，标题注明当前席位名（如 `态势雷达 · new-api`），严格只展示该席位作用域的 4 组动态、空转项、Retro 队列、专属 Wiki 与已完结派发折叠 |
| 输入区上方提示条 | `conversation.input.dock` | 仅展示当前席位未消费动态计数（`N 项动态 · 同步给当前总控`） |
| 斜杠命令 | `commandUi.register`（`/chief-of-staff`、`/cos`） | 按当前会话工作目录智能排序推荐席位：一键接管为指定席位、一键新建独立席位并接管、或直跳其他席位对话 |
| 总控台主页面 | `main` (`chief-of-staff`) | 顶部横向席位胶囊条（`全局兜底` / `new-api` / `推特运营` / `+ 新建席位`），支持原生 `Modal` 新建与编辑席位（名称、作用域、项目独占多选、自动建专属项目、`focusPrompt`、休眠开关、唤醒策略、最大深度、夜间整理与定时巡检） |
| 任务看板回链 | `task-board` 顶栏与卡片菜单 | 按当前筛选项目或任务所属 `projectId` 自动打开对应专职总控会话（无专职则打开默认兜底席位） |

## 7. 升级实现路线（v2 -> v3 增量）

1. **Step 1：`packages/task-board` 薄字段补齐**
   - `lib/index.js` 增加 `deskId` 字段透传、`hydrateDispatchedMeta` 方法；`src/client.board.js` 透传 `projectId` 给 `window.__DSH_COS__`。
2. **Step 2：`packages/chief-of-staff` 多席位引擎与容错升级**
   - `lib/state.js` 升级 `normalizeRegistry` / `normalizeDesk`（含 `scope`、`projectIds`、`focusPrompt`、`paused`、`nightlyTidyUp`、错峰 cron 生成）、多席位路由解析器与 `activeTurnMode` TTL。
   - `lib/store.js` 升级为 `desks.yaml` + `desks/<deskId>/{inbox.jsonl, dispatches.json, wiki/}`，提供旧版单 `desk.yaml` 自动迁移与删除席位 `_archived/` 保护。
   - `lib/index.js` 升级全部 HTTP 路由（新增 `/chief-of-staff/desks` CRUD、暂停开关、按 `deskId` 作用域化全部现有接口与 6 个 Agent 工具）、启动时回灌 `dispatches.json`、单会话单席位约束与死会话自愈。
3. **Step 3：多席位对话原生 UI**
   - `src/client.js` 升级顶栏席位下拉切换胶囊、右侧雷达按当前席位定界、`/cos` 菜单支持多席位接管与新建、Desk 主页面新增席位胶囊条与原生 `Modal` 席位编辑器（支持亮/暗双主题与窄屏）。
4. **Step 4：实机多席位端到端验收与截图**
   - 隔离 `dsh web` 实例同时创建 3 个席位：`default`（全局兜底）、`new-api`（绑定 `NA` 项目 + Go 研发 `focusPrompt`）、`twitter`（`standalone` 独立领域 + 推特运营 `focusPrompt`）。
   - 验证强隔离（`NA-1` 报错只进 `new-api` 雷达与 inbox，零渗入 `twitter`；`twitter` Wiki 与 `new-api` Wiki 物理隔离；重启模拟后 `dispatches.json` 血缘恢复；看板切到 `NA` 点 `✦ 总控` 直达 `new-api` 总控；顶栏胶囊 1 键从 `new-api` 切到 `twitter` 总控；验证暗色模式），并采集对比截图 + 全仓 `pnpm run check` + `docs:typecheck`。
