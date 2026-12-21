# Foldwork MCP 读写协议

各专项共用。只读按第 1 步查到结果即返回；写入按需走到第 4 步。一次逻辑写入只用一个入口。

## 1. 定位和授权

- 使用受信的官方 MCP，下文省略服务名前缀。连接需 `mcp`，查询需 `artifact:read`。用 `workspace_list({})` 确认已授权的工作区，新建显式传 `workspaceId`。作品或写入范围不唯一时先确认。
- 已有作品先 `entity_query({spaceId})`。从实时结果核对工作区、标题、`rev`、`frozen`、`latestSubmission`、协作者和目标实体 ID。指定旧版用 `revision` 读 graph、outline 或 variants；写入基线始终取实时图。
- 内容写入需 `artifact:write` 和当前环境的写入授权。冻结时停止改写，按需展示旧稿；用户要求另拟才新建。保留锁定项。遇到同块在编、覆盖风险或写入目标不明，先核实，必要时改提[建议](../../artifacts-feedback/SKILL.md)。
- 待审稿改内容会使原稿过时。先告知影响，意图不明确时确认；换稿按[送审与撤回](../../artifacts-memorial/references/review.md)处理。公开分享、发布、送审、撤回、接入私有数据各需相应授权。

## 2. 选型和准备

新选元素时查 `plugin_catalog({workspaceId})`，再用 `plugin_catalog({workspaceId,type})` 确认候选。只用 `found:true` 且 `plugin.status` 为 `active` 的类型。按 `plugin.typeDef` 核对属性、默认值、尺寸、视图和示例，检查所需能力已授予。用真实内容替换示例和默认演示数据。

图片先 `asset_upload({workspaceId,filename,mimeType,dataBase64})` 上传到同一工作区，使用返回的素材 ID 和 URL。

## 3. 提交一项逻辑变更

接受 `txId` 的操作每笔用独立 UUID。派发领取凭证另按反馈协议。以下为 `artifact_mutate` 参数：

- 新建：`{workspaceId,title,txId,initialGraph:{focusEntityId,entities,edges}}`。实体用 `{id,type,props}` 加所需的父级、顺序或几何字段。父级、焦点、连线和笔迹只引用本次唯一短名；保存后用返回的 `entityIds` 映射到持久 ID。选模板时用 `template` 替换整个 `initialGraph`。批量截图另有独立入口。
- 续改：无差异就结束。否则提交 `{spaceId,baseRev:rev,txId,summary,ops}`。内容用 `{op:"entity.props",id,set:{text}}` 等，仅填变动属性；位置与新增节点见[布局与连线](layout.md)。保留无关实体、属性和人工调整。
- 超时先查已知作品的版本和差异。创建未拿到 ID 时，同名记录不是成功证据；在原工作区用原入口、原载荷、原事务号重试，按返回的 ID 回读。其他重试也原样复用请求。事务号与载荷不符或结果仍不明则停止。
- 版本冲突重读实时图及 `entity_query({spaceId,view:"diff",fromRev:baseRev})`，只合并自己的差异。冲突无法安全消解时询问；合并后用新基线和新号。

## 4. 回读交付

保存返回的 `spaceId`、`rev`、`url`。用 `entity_query({spaceId,revision:rev})` 核对成品和版本链接，涉及笔迹加 `includeStrokes:true`；续改可用 `view:"diff",fromRev:baseRev,toRev:rev` 检查范围。按专项标准验收，缺项修正后重验。回读失败时保留 ID，说明已保存但未核实。

交付已核实的作品链接和版本，说明改动及未验证项。链接不代表已送审、发布或授权。需要渲染验证时，仅在用户允许浏览器验收、工具列表有 `artifact_render` 时使用；传 `spaceId,rev,expect`，运行微应用加 `view:"run"`。以实际结果报告，静态检查不能证明画面、交互或数据连接成功。
