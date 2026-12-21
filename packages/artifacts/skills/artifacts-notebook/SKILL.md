---
name: artifacts-notebook
description: 从叠作 Foldwork 工作区资料查原文、核实出处，整理带引用的资料卡、知识图谱、闪卡或可搜索资料表。
---

# 让每条主张能回到原文

1. **找依据。** 按[共用读写协议](../artifacts-canvas/references/authoring.md)确认范围。查询额外需要 `source:read`。用 `workspace_list({workspaceId,includeSources:true})` 选已启用、与作品相关的资料，对照标题、原文和 `citationKey`。只问出处时给必要摘录与编号，到此结束。
2. **区分原文与推断。** 关键主张旁标实际编号，如 `[S1]`。来源冲突时并列差异和各自依据；找不到证据就标待核实。只摘录获准分享的必要片段。
3. **按用途组织。** 查关系用[画布](../artifacts-canvas/SKILL.md)的导图和 `core/source-card`，卡片写 `{title,sourceId,citationKey,quote}`，连向所支持的主张。连续阅读用[文稿](../artifacts-memorial/SKILL.md)。资料表、闪卡等先查 `core/studio-card`。可搜索的表用 `studioKind:"data-table"`，`payload.table` 放列名 `columns` 和每行与列数相同的字符串数组 `rows`，将真实 citationKey 填进「引用」列。需旁证批注时按[反馈](../artifacts-feedback/SKILL.md)创建 `intent:"evidence"` 锚点。
4. **逐条验收。** 保存后从主张沿编号或连线查回原文，核对引用对象、上下文和数字。列明仍缺依据的结论，交付可追溯的版本。
