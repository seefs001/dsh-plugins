---
name: artifacts-notebook
description: 查阅叠作 Foldwork 工作区资料，引用原文，生成有据可查的资料卡、导图和派生作品。
---

# 从资料到作品

1. 使用 Foldwork MCP 的 `workspace_list({workspaceId,includeSources:true})`。需要 `mcp`、`artifact:read` 和 `source:read`。选择已启用且与目标作品相关的资料，核对 `citationKey`、原文段落与标题。找不到依据时标记待核实，不猜编号。
2. 只引用必要片段，不把私密资料全文复制到可分享作品。正文使用实际编号，例如 `[S1]`。资料卡使用 `core/source-card` 的 `{title,sourceId,citationKey,quote}`，用连线指向它支持的主张。
3. 写入需要 `artifact:write`。用 `plugin_catalog({workspaceId,type})` 查 `core/mindmap`、`core/studio-card` 等的当前属性契约。整理为 [空间画布](../artifacts-canvas/SKILL.md) 或 [文书](../artifacts-memorial/SKILL.md)，用 `artifact_mutate` 保存，交付前核对每条引用能回到对应原文。
4. 需要旁证时用 `anchor_thread({action:"create",spaceId,entityId,txId,intent:"evidence",selector,body})` 添加可定位的批注，另需 `feedback:write`。
