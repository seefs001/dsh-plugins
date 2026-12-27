---
name: artifacts-dsh
description: 在 DSH 创建或交付可独立阅读、编辑、批注或运行的叠作 Foldwork 作品，找回、打开或续改会话和项目里的旧稿。
---

# 在 DSH 交付作品

## 1. 判断用户想拿到什么

用户要独立使用的成品，即使没说 Foldwork 也按作品处理。只要解释、对话里的表格或代码片段，直接回答；指定仓库改动或本地文件，按要求改文件。查资料、看批复、回复问题不自动新建作品。

- 「打开刚才的」「继续改」先用 `artifact_context({scope:"session"})`，跨会话查同项目用 `scope:"project"`。按标题、任务和指向选记录，多个匹配先确认。记录只用于定位。
- 只用当前受信服务的裸作品 ID，或核对来源完全一致后从 `/a/<id>` 提取，保留指定的 revision。内容和版本从官方服务回读。只展示已有作品，用官方 MCP 的 `entity_query({spaceId:id})` 回读（指定版另传 `revision`），核实后直达第 3 步。
- 方向明确就自主规划和检查。写入前确认已有相应授权；目标不明、会覆盖用户修改或有不可逆影响时，说明具体影响再询问。

## 2. 渐进加载权威规范，按需组合写一次

官方创作 Skills 由 Foldwork 服务端统一托管（同一份权威数据源，不依赖本地副本）。**严格按需渐进加载**：每次只按当前意图加载对应的 **1 个** Skill（直接调用 `skill({name})` 或 MCP `skill_guide({skill})`），其中的 `references/*.md` 仅在步骤明确引用时再通过 `skill_guide({skill,reference})` 拉取，严禁一次预读全部。

| 用户意图 | 加载的单一 Skill |
| --- | --- |
| 按固定格式/模版套写、查模版或沉淀新模版 | 优先命中对应的 `/tpl-<slug>`（已暴露为 Skill 的高频模版）；否则加载 `artifacts-templates`，经 `template_catalog`（`list`/`inspect`）读取契约并用 `artifact_mutate({fromTemplate})` 克隆填槽与校验，沉淀或更新模版用 `template_manage` |
| 处理派发、图片锚点、批注或建议 | `artifacts-feedback`（模式决定能否改稿） |
| 查工作区原文、带出处整理 | `artifacts-notebook` |
| 组织计划、架构图、子画布、方案、数据概览或界面草图 | `artifacts-canvas`（文档内架构/版图优先 `subcanvasInsert` 原生子画布） |
| 写报告、提案、送审或查批复 | `artifacts-memorial` |
| 原生元素不足，需要计算、联动、实时订阅或明确要应用 | `artifacts-live` |

已勾选 `exposeAsSkill` 的用户/工作区/公开模版会在 `seefs_artifacts` MCP 鉴权连接后动态映射为 `/tpl-<slug>`，按需懒加载轻量契约并附 `baseSkill` 指针（需补充基础创作规范时再加载对应 `baseSkill`）；调用 `template_manage` 更新模版后目录自动刷新。未连接或连接旧版服务端时直接回退至上方常规创作 Skill。

有本地源文件或需连续改稿，优先读[官方 CLI](references/cli.md)。实体编排、查资料、批注、派发和评审用官方 MCP，遵循 `skill_guide({skill:"artifacts-canvas",reference:"authoring.md"})` 的共用读写协议。一次逻辑写入只走一个入口。需连接项目或文件时，编写应用前读[宿主数据](references/host-data.md)。

专项中的 MCP 工具属于 `seefs_artifacts`。原生 Pi 在 codemode 中用 `await tools.mcp__seefs_artifacts__entity_query({spaceId:id})`；ACP 用 `dsh_mcp.call_tool({server:"seefs_artifacts",tool:"entity_query",arguments:{spaceId:id}})`。

## 3. 核实后交付

1. 回读成品并通过专项验收。用核实的标题、作品 ID（CLI 的 id 或 MCP 的 spaceId）和版本。只查阅或回复时直接给结果；需要展示时才对每件最终成品调用一次 `artifact_present`。
2. 默认传正整数 `rev` 固定只读交付版。用户要直接编辑、拖动元素或连接实时数据时省略 rev，打开实时最新版。若同时指定固定版，保留指定版本并说明须切换到实时版；需二选一时先确认。模式选 `full` 完整展示、`compact` 紧凑引用、`run` 运行应用。run 不解除只读。仅定位具体元素时传 `entityId`，关联同项目任务时传 `taskId`。
3. `artifact_present` 和 `artifact_context` 属于 DSH。原生 Pi 用 `await tools.artifact_present({id,title,rev,mode:"full"})`；ACP 用 `dsh_mcp.call_tool({server:"dsh_tools",tool:"artifact_present",arguments:{id,title,rev,mode:"full"}})`。核对返回的关联记录与目标一致。
4. 说明交付内容、版本和实际验证范围。展示失败时给已保存的 ID、受信链接及失败原因，不重新创建。交付不代表已送审、批准、发布或获得数据访问权。
