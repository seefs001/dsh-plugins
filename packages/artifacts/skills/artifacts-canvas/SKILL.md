---
name: artifacts-canvas
description: 在叠作 Foldwork 组织空间画布、截图标注板、导图与方案探索板，调整节点和连线，或根据反馈迭代多组方案。
---

# 空间画布

使用 Foldwork MCP，需 `mcp`、`artifact:read`，写入另需 `artifact:write`。可运行应用见 [微应用](../artifacts-live/SKILL.md)，正文和送审见 [奏折](../artifacts-memorial/SKILL.md)。

1. 用 `workspace_list({})` 选工作区。查询 `plugin_catalog({workspaceId,type})` 取得属性契约与尺寸。按阅读路径排布，留出间距，先给证据和结论，避免卡片遮挡。图片通过 `asset_upload({workspaceId,filename,mimeType,dataBase64})` 上传，不嵌入本地路径。
2. 新板用一次 `artifact_mutate` 写入整个 `initialGraph`。实体短名只在本次请求内有效，父节点、连线、笔迹和焦点都引用短名。下例中 `image` 是上传结果。

```js
artifact_mutate({
  workspaceId, title, txId,
  initialGraph: {
    focusEntityId: "screen",
    entities: [
      { id: "screen", type: "core/media", x: 80, y: 80, w: 620, h: 440,
        props: { title, assetId: image.assetId, url: image.url, alt } },
      { id: "note", type: "core/sticky", x: 780, y: 80,
        props: { text: conclusion, color: "amber" } }
    ],
    edges: [{ from: {entityId:"screen",port:"right"}, to: {entityId:"note",port:"left"},
      props: { style:"orthogonal", arrowEnd:true } }]
  }
})
```

3. 保存返回的 `spaceId`、`entityIds` 与 `url`。迭代前调用 `entity_query({spaceId,includeStrokes:true})` 获取当前图、批注和协作者。冻结则停止。用 `artifact_mutate({spaceId,baseRev:rev,txId,summary,ops})` 原子提交。每次写用新 UUID，网络重试保留原号和请求。冲突重读并合并，不能无条件覆盖。
   - 移动或调整大小用 `{op:"entity.place",id,patch:{x,y,w,h,z,parentId,rank}}`，只填变化字段。内容修改用 `{op:"entity.props",id,set:{text}}`。
   - 新增节点用 `{op:"entity.create",value}`。与初建短名不同，`value` 需完整实体，包括唯一 ID、spaceId、type、schemaVersion、parentId、rank、x/y/w/h/z、locked、props、plugin 与 contentRev:1。plugin 取目录的 id、version、digest。
   - `edge.put` 的 value 包含 id、spaceId、type、from、to、props。笔迹 `stroke.add` 的 entityId 为 null 时使用画布坐标，绑定实体时使用局部坐标。
4. 方案探索可先用 `template:"variant-board"` 创建，再 `entity_query({spaceId,view:"variants"})` 检查基线、已采纳方案和便签。用 `artifact_mutate({spaceId,baseRev:rev,txId,variantRow:{heading,fromEntityId,variants}})` 增加一组 1 至 8 个方案，写明各自意图、适用场景与代价，不代用户选择。
5. 标记图、锚点和回执按 [反馈处理](../artifacts-feedback/SKILL.md) 操作。用 `entity_query({spaceId,view:"diff",fromRev})` 核对变更，交付作品 URL 与仍需确认的问题。
