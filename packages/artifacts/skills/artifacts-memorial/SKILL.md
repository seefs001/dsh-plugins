---
name: artifacts-memorial
description: 在叠作 Foldwork 交付 Markdown 奏折、决策简报、视觉比稿，送审或撤回指定版本，查看批复并修订冻结前的作品。
---

# 奏折与送审

面向没读过对话的人。除非用户明确缩小范围，覆盖整次任务的目标、有效结论、变更、证据和剩余风险。先写建议及影响，分清实测、推断和未验证项。每个待决问题给出选项、代价和推荐理由。不要附聊天流水账、凭据或未经许可的内部链接。

通过 Foldwork MCP 操作。`mcp`、`artifact:read` 用于查询，创建、修改、送审、撤回另需 `artifact:write`。批注和派发处理另需 `feedback:write`。

## 新建

用 `workspace_list({})` 确定工作区。用 `plugin_catalog({workspaceId,type})` 核对类型。只读简报省略决策卡。用 `initialGraph` 一次提交全部内容，不混用 `template`、`spaceId` 或 `ops`。下例的变量均替换为真实内容。

```js
artifact_mutate({
  workspaceId, title, txId,
  initialGraph: {
    focusEntityId: "brief",
    entities: [
      { id: "brief", type: "core/document",
        props: { title, conclusion, impact, unverified, decisionPrompt, markdown } },
      { id: "decision", parentId: "brief", rank: 1, type: "core/decision",
        props: { title: decisionPrompt, prompt: decisionPrompt,
          options: [{ id: "a", label: optionA, summary: costA },
                    { id: "b", label: optionB, summary: costB }] } }
    ]
  }
})
```

- `markdown` 是全文。需要分块协作时，按 `rank` 添加 `core/prose` 子实体，避免与全文重复。用 `entity_query({spaceId,view:"outline"})` 检查阅读顺序。
- 图片用 `asset_upload({workspaceId,filename,mimeType,dataBase64})`。视觉比稿先核对 `ext/visual-compare` 可用，将同一轮基准图和实测图的 `assetId`、`url` 配对写入 `rounds`。空间排版见 [画布](../artifacts-canvas/SKILL.md)。
- 返回 `entityIds` 将稿内短名映射为持久 ID。保留 `spaceId`、`rev`、`url`。每次逻辑写入使用新 UUID 作为 `txId`。超时重试原请求，不能换号或更改载荷。

## 交付前核对

保存后用 `entity_query({spaceId,view:"outline",revision:rev})` 核对可见正文和版本链接，再读同版本 graph 检查问题、选项和预算。仅在用户允许浏览器验收且本地工具列表包含 `artifact_render` 时，调用 `artifact_render({spaceId,rev,expect:"正文中的关键短句"})` 检查两个视口。报告失败先修订并核对新版本。若不能渲染，明确说明只检查了数据。只读链接用来回看，审批必须使用送审稿。

## 送审与修订

1. 调用 `entity_query({spaceId})` 检查正文、待决项、`rev`、`latestSubmission` 与 `frozen`。冻结时不要修改、撤回或解冻。可交付已有 URL；用户要求另拟时创建独立草稿。
2. 仅需交付作品时不送审。需要本人批复时调用 `review_dispatch({action:"submit",spaceId,baseRev:rev,txId,note})`。使用返回的 `submission.id` 和 `version`，不要把工作区 `rev` 当作稿次。提交成功只代表待审，不能宣称已获批准。
3. 用 `review_dispatch({action:"list_pending",workspaceId})` 查待审作品。用 `action:"list",spaceId` 查历次送审，`action:"get",spaceId,submissionId` 查指定快照、理由和批复。只有本人可在工作台批准、退回或解冻。不要写 `review.append` 或伪造决定。
4. 修订前读 `entity_query({spaceId,view:"feedback"})`。按 [反馈处理](../artifacts-feedback/SKILL.md) 定位并答复。已有送审稿且需换稿时，先按授权调用 `review_dispatch({action:"withdraw",spaceId,submissionId,baseRev:rev,txId,reason})`。送审后正文变化会使原稿 `stale`，不能用旧批复代替新稿审批。
5. 更新同一作品，保留仍然有效的内容。版本冲突时重读最新图，核对 `view:"diff",fromRev`，合并后用新 `txId`。核对最终版本和用户可见差异，再视需要重新送审。交付作品 URL、稿次、状态和待决问题。
