---
name: artifacts-feedback
description: 处理叠作 Foldwork 的定向派发、只问、侧聊、退改和标记图，定位、回复或解决锚点批注，提出行内修改。
---

# 先分清派发和已发布批注

官方 MCP 查询需 `mcp` 和 `artifact:read`，派发操作及批注写入另需 `feedback:write`。按用户授权处理指定目标。仅有作品链接时走已发布批注；评审人退回稿件走[评审流程](../artifacts-memorial/references/review.md)，不据此领取派发。

## 有派发编号，或明确要求处理收件箱

使用 Agent 身份调用 `anchor_thread`。每步带 `spaceId`。查待办用 `{action:"list_dispatches",target,status:"pending"}`，目标默认 `inbox`，只查指定收件人。

1. **领取。** 每条派发生成独立 UUID 作为 `claimToken`。用 `{action:"claim",dispatchId,target,claimToken}`，后续操作及重试沿用同一编号和凭证。
2. **读上下文。** 核对模式、`context.note`、threads、entities、returnPath。按 `context.images` 顺序将图片块对应到 threadId。私密原文、图片和凭证只用于本次处理。
3. **消费。** 用 `{action:"consume",dispatchId,claimToken}`，确认消费成功再行动。撤销、过期、凭证冲突或状态不明时停止。遇到 `replayed:true` 看返回的 status：completed 即结束；consumed 对照本次派发的执行记录、原提交返回和作品差异恢复进度。仅凭最新版本不能认定是本次退改。无法排除已执行时停下，不重新领取。
4. **按模式完成。** 调用 `{action:"complete",dispatchId,claimToken,...result}`，核对状态为 completed。回执失败保留已有结果，仅重试原回执。

| 模式 | 行动和 result |
| --- | --- |
| ask、side | 仅通过 `{reply}` 答复，作品保持原样，省略 resultRev |
| revise | 消费后按[共用读写协议](../artifacts-canvas/references/authoring.md)重读实时图，核对锚点与原稿差异，修改并回读同一作品。用 `{resultRev}` 回传本次消费后实际改动实体、连线或笔迹的提交版本 |

仅有批注或送审版本、没有实际内容变化、冻结或无法完成时说明阻塞原因，不伪造退改回执。

## 已发布批注与行内建议

读 `entity_query({spaceId,view:"feedback",includeStrokes:true})` 获取开放批注、建议和批复。查历史用 `anchor_thread({action:"list",spaceId,entityId})`。遇到 stale、锚点失效或有人在编，重读原文并重新定位；目标仍不明时先问。

- **只查看**：返回定位和结论。需要写入时先按[共用读写协议](../artifacts-canvas/references/authoring.md)核对实时基线和权限。
- **批注操作**：`anchor_thread` 带 spaceId、baseRev、txId。create 传 entityId、body、selector；reply、resolve、reopen 传 threadId，reply 另传 body。引用用 `{kind:"quote",exact,prefix,suffix}`。图片用 `{kind:"image",assetId,x,y,w,h}`，按原图归一化坐标，点选省略 w、h。自定义锚点保留 type、schemaVersion、data。
- **只提建议**：需 `artifact:write`。单独发 `artifact_mutate({spaceId,txId,suggestedEdit:{entityId,baseContentRev,originalText,proposedText,rationale}})`。核对建议已记录，留给用户采纳。
- **实际修复**：用 `artifact_mutate({spaceId,baseRev:rev,txId,ops,addressedThreadIds})` 随内容变更一并解决确已处理的已发布批注。没有符合条件的批注时省略该字段。回读内容和线程状态，分别报告已处理与未解决项。
