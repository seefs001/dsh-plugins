---
name: artifacts-feedback
description: 领取叠作 Foldwork 定向反馈、读取标记图，处理只问、退改、侧聊，回复或解决文档、图片、微应用锚点批注及行内改稿。
---

# 处理反馈

查询用 `mcp`、`artifact:read`，批注和派发还需 `feedback:write`，修改作品还需 `artifact:write`。只有作品链接时，直接看下方「处理已发布批注」。收到派发编号时，先领取，不把普通批注当作派发。

## 定向反馈

1. 以用户提供的 `spaceId`、`target`、`dispatchId` 为准。找待办用 `anchor_thread({action:"list_dispatches",spaceId,target,status:"pending"})`，默认目标为 `inbox`。不要枚举其他收件人。
2. 每条派发生成独立随机 UUID 作为 `claimToken`，仅用于此次协议，重试沿用。调用 `anchor_thread({action:"claim",spaceId,dispatchId,target,claimToken})`。读 `context.note`、`threads`、`entities` 和 `returnPath`，图片块按 `context.images` 顺序对应 `threadId`。保留处理所需上下文，不转发私密原文、图片或领取凭证。
3. 读完后调用 `anchor_thread({action:"consume",spaceId,dispatchId,claimToken})`，确认成功后才执行。已撤回、已过期、凭证冲突或无法确认时停止。已消费的记录不能重新领取，不要另起一份重复操作。
4. 按模式处理并通过 `anchor_thread({action:"complete",spaceId,dispatchId,claimToken,...result})` 回执。
   - `ask` 只问、`side` 侧聊：返回 `{reply}`，不修改作品，不填 resultRev。
   - `revise` 退改：消费后读取当前图，核对锚点与原稿差异，提交并查验同一作品的新内容版本，回传 `{resultRev}`。使用内容提交返回的 rev，不用批注版号。冻结或无法完成时说明原因，不伪造回执。

## 处理已发布批注

- 调用 `entity_query({spaceId,view:"feedback",includeStrokes:true})` 查看开放批注、待处理改稿与批复。用 `anchor_thread({action:"list",spaceId,entityId})` 查看实体上的完整已发布历史。若 `stale`、锚点已失效或有人正在编辑，查询最新正文并重新定位，不盲目替换。
- 新建、回复、解决或重开使用 `anchor_thread` 的 `create`、`reply`、`resolve`、`reopen`。传 `spaceId,baseRev,txId`。新建传 `entityId,body,selector`，其他操作传 `threadId`，回复还需 `body`。引用用 `{kind:"quote",exact,prefix,suffix}`；图片用 `{kind:"image",assetId,x,y,w,h}`，坐标归一化到原图，点选省略 w/h。保留自定义锚点的 type、schemaVersion 和 data。
- 只提建议时单独用 `artifact_mutate({spaceId,txId,suggestedEdit:{entityId,baseContentRev,originalText,proposedText,rationale}})`，不代用户采纳。
- 实际修复时用 `artifact_mutate({spaceId,baseRev:rev,txId,ops,addressedThreadIds})` 一并解决已处理的已发布批注。未解决或仅在派发上下文出现的草稿不列入。独立回复和提交使用不同 UUID。超时原样重试，版本冲突重读后再生成新请求。不要修改冻结作品或代替人作批复。
