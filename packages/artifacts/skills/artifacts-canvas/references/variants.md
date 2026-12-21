# 截图和方案

- **标注一张图**：上传后放 `core/media`，在 props 写 `assetId,url,alt`。说明用邻近便签或连线；要把反馈留在图中某处，用[图片锚点](../../artifacts-feedback/SKILL.md)。
- **排一批截图**：按用户顺序上传。用 `artifact_mutate({workspaceId,title,txId,screenshotBoard:{layout:"grid",images}})`，每项 `{assetId,title}`，缺尺寸时补原图 width、height。布局可选 grid、row、column。追加时去掉 title，传 spaceId、baseRev，排在已有内容下方。此请求单独提交，回读检查顺序、比例和标题。
- **新建可比较方案**：用 `initialGraph` 放置所需数量的 `core/variant-card`。每案写标题、意图、适用场景和代价。可点击的方案在各卡的 `html`、`css`、`js` 中实现操作与反馈，纯图片预览用 `assetId`、`imageUrl` 并清空默认 `html`、`css`、`js`。获准运行验证时逐案检查点击结果；只做静态检查时说明未实测交互。`template:"variant-board"` 自带示例，仅用于明确要示例板的场景。
- **追加一轮**：读 `entity_query({spaceId,view:"variants"})`，核对基线、已采纳方案和便签。用 `artifact_mutate({spaceId,baseRev:rev,txId,variantRow:{heading,fromEntityId,variants}})` 追加 1 至 8 案。沿用上述方案字段。回读确认方案数量、差异和用户原选择。
- **核对视觉偏差**：需要卷帘、叠图或差异时先查 `ext/visual-compare`。按其契约在 rounds 配对同一轮、同一条件下的基准图和实测图，核对 assetId、url 和方向。不可用时可做并排对照，明确哪些差异未测。
