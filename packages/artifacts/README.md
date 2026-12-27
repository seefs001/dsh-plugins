# 叠作 Foldwork（dsh-artifacts）

让助手通过 Foldwork 官方 MCP 或 CLI 创作，交付到 DSH 当前对话。作品只存放在 Foldwork。插件负责把作品与会话、项目、任务关联，向作品提供经你确认的数据。它不会迁移旧奏折或画布。

## 安装

先准备能登录的 Foldwork 站点和对应的服务端。在 DSH 的插件管理中添加本包，或从仓库安装：

```sh
dsh plugin --profile web add "github:seefs001/dsh-plugins#main&path:/packages/artifacts"
```

本地开发可在仓库根目录把安装源换成 `"link:$PWD/packages/artifacts"`。不要与上游示例插件 `@seefs/artifacts-dsh` 一起启用，两者都提供 `/artifact`。

## 连接同一套服务

例如，站点和服务端分开运行时，在启动 DSH 的环境里设置：

```sh
export SEEFS_ARTIFACTS_ORIGIN=http://127.0.0.1:3173
export SEEFS_ARTIFACTS_URL=http://127.0.0.1:3180
```

同域部署只设 `SEEFS_ARTIFACTS_URL` 即可。两个值都用完整来源，不带路径、查询或 `/mcp`。非本机服务必须是 HTTPS。

1. **Agent 授权**。设置地址后重启 DSH，打开「插件 → 叠作 Foldwork → 连接 Foldwork」。若显示「需要重新连接」，点击「重新连接」。在运行 DSH 的电脑上用浏览器确认授权。插件为 `seefs_artifacts` 请求 MCP 连接、作品读写与保持连接权限，不申请公开分享权限。已配置令牌或已有同名连接时，插件不显示登录按钮。没有账号面板的宿主可以使用权限受限的 `SEEFS_ARTIFACTS_TOKEN`，包含 `mcp` 和实际操作需要的权限，例如 `artifact:read`、`artifact:write`。不要把令牌放进对话、命令参数或本仓库。已有同名连接时插件不会替换它，确认它指向同一服务。没有 MCP 管理器时可在宿主手动连接该服务的 `/mcp`。连接不经本插件代理。
2. **网页展示**。在同一浏览器登录作品站点。将 DSH 页面的精确来源（如 `http://127.0.0.1:3080`）加入 Foldwork Web 构建和服务端运行环境的 `VITE_ARTIFACTS_EMBED_ORIGINS`。本机统一主机名，不混用 localhost 和 127.0.0.1。网页登录、MCP 授权、CLI 登录互不替代。
3. **按需使用 CLI**。运行 `foldwork help`（旧命令 `seefs-artifacts help` 仍可用），或在可信的 Foldwork 仓库中运行 `bun packages/cli/src/index.ts help`。CLI 使用 `SEEFS_ARTIFACTS_URL`，不读 `SEEFS_ARTIFACTS_ORIGIN`。使用设备登录前确认目标地址。没有 CLI 也可以经 MCP 完成创作。
4. **参谋送审**。可设 `SEEFS_ARTIFACTS_WORKSPACE_ID` 指定决策稿工作区，默认使用 MCP 当前身份可见的首个工作区。此项不限制官方 MCP 的权限。通过工作区权限限制访问范围。

没有设置上述连接参数时，插件不自动连接 MCP，仍可用 `/artifact art_123` 在默认站点 `http://127.0.0.1:3173` 查看作品。

## 从对话交付

试试“把当前项目的任务做成可筛选的仪表盘，交付到这里，先不要发布”。继续说“把刚才那张图按状态分组”，助手可从交付记录找回 ID，修改原作品。

- Agent 本地仅随包提供 DSH 宿主入口 [artifacts-dsh](skills/artifacts-dsh/SKILL.md)；Foldwork 官方静态创作 Skill（`artifacts-canvas`、`artifacts-feedback`、`artifacts-live`、`artifacts-memorial`、`artifacts-notebook` 及模版元技能 `artifacts-templates`）经 `foldwork-remote` 直接从所连 Foldwork 服务端的 `/skills/index.json`（及 MCP `skill_guide` / `foldwork://skills/...`）按需渐进加载，不再在插件包内维护冗余副本。当 `seefs_artifacts` MCP 已鉴权连接且服务端支持 `template_catalog` 时，插件还会经 `foldwork-templates` 通过鉴权 MCP 通道将勾选暴露为 Skill 的模版动态懒加载为 `/tpl-<slug>`，并在连接就绪或调用 `template_manage` 后自动热刷新；未连接、未鉴权或连接旧版服务端时静默降级为空列表，不影响既有技能。若宿主不支持 `skills.registerProvider`，仍保留本地 `artifacts-dsh`，可通过 MCP `skill_guide` / `template_catalog` 按需读取。MCP 服务端提供实际工具清单。CLI 使用原生命令和工作副本。
- 保存并核实后调用 `artifact_present({id,title,rev,mode:"compact",sources:["project.tasks"]})`。还可指定 `entityId` 定位卡片或 `taskId` 关联同项目的任务板任务。交付只记录引用，不创建、批准或发布作品，不从命令输出自动猜测作品 ID。带正整数 `rev` 的交付卡默认打开只读交付版，可对比改动。先切换到实时最新版再修改或连接数据，返回交付版会断开授权。未指定版本时打开实时作品。`/artifact` 支持本站 `/a/作品ID?revision=2` 链接。需要支持固定版本的 Foldwork 服务。
- `artifact_context({scope:"session"})` 返回当前目录下本会话最近交付的不同作品，最多 40 件。`scope:"project"` 扩大到同一目录的会话。DSH 存储域最多保留 2000 条按站点、目录、会话、轮次和作品区分的记录。记录包括标题、版本、ID、时间、展示方式、数据请求键，不含正文、令牌、文件内容或授权。
- 支持轮次插槽时，在回答下以卡片网格查看本轮交付（超过 4 件自动折叠）；支持右栏时可并排查看并自动更新标签标题，否则在主面板打开，并在查看器中一键在右栏与主面板之间切换。历史加载不抢焦点。
- 打开侧栏「作品」、消息动作或 `/artifact` 进入作品中心，可在「本会话」「当前项目」「全部最近」之间切换，按标题、任务号或会话检索，也可直接粘贴作品 ID 或本站 `/a/<id>` 链接回车打开。同一作品的多次交付按作品归组并保留版本快捷入口；已关联任务或来源于其他会话时支持一键跳转任务板与原会话。
- 在实时最新版点「连接数据」（只读交付版可点「切实时连接」一步切换并打开连接弹层），查看已按作品请求分组的数据来源，确认摘要与可选 JSON 明细后选择一次共享或持续同步。同步发生网络波动时保留当前画面并支持原地重试。连接仅限本次查看，关闭、切换作品或断开后停止。微应用另需在作品「连接与收集 → 应用权限」授权相应版本。发消息、领取会话摘录、派发反馈和运行日程会请求确认。反馈处理依赖官方 `anchor_thread` 与远端托管的 `artifacts-feedback` Skill。

## 集成边界

- 数据键、文件名和类型见[宿主数据](skills/artifacts-dsh/references/host-data.md)。本机文件只读你选中的文件，每个最多 512 KiB，每个请求最多 12 份。通配符不会扫描目录。持续同步只在查看器可见时刷新；不支持文件句柄的浏览器只能分享文件快照。Git 和日程依赖对应 DSH 服务，GitHub 读取当前仓库面板摘要，参谋统计是全局数据。
- 面板跳转使用 `getPanelNavBus().navigate('artifacts', {artifactId, sessionId})`。作品 ID 为裸 ID，不接受外站跳转。参谋和事件路由通过宿主桥接调用官方 MCP，送审成功后产生 `artifacts/submitted`。CLI 在宿主外的送审不会自动通知 DSH。
- 查看器中的 Embed SDK 与会话动作取自 Foldwork 的 `apps/web/public/embed/sdk.js` 和 `integrations/dsh/client.js`；官方静态创作 Skills 直接从 Foldwork 服务端 `/skills/` 与 MCP `skill_guide` 实时按需拉取，用户/工作区模版 Skills 严格经鉴权 MCP `template_catalog` 按需懒加载（绝不走无鉴权 `/skills/*`），插件包内不再重复存储。升级时仅需同步 SDK 与会话动作，保留 DSH 模块格式、可取消的权限确认与来源校验。不要将远端脚本加载到 DSH 主页面。
