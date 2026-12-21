---
name: artifacts-memorial
description: 在叠作 Foldwork 写报告、Markdown 奏折、决策简报或视觉验收稿，送审、撤稿、查批复、按退回意见修订。
---

# 写给没读过对话的人

只查批复、送审或撤回，直接读[评审流程](references/review.md)。只排方案、看图片差异用[画布比稿](../artifacts-canvas/references/variants.md)。收到反馈派发先走[反馈协议](../artifacts-feedback/SKILL.md)。

1. **确定读者和问题。** 写清读者看完要知道什么或决定什么。默认覆盖整次任务，按用户指定范围收窄。先给结论和影响，再列目标、变更、证据、剩余风险。分清实测、推断与待核实项。删去对话流水账、凭据和未授权的内部信息。
2. **组织证据。** 引用原文按[资料](../artifacts-notebook/SKILL.md)核对。比较用矩阵，趋势用图表，行动项用清单。每个待决问题列可选方案、代价和推荐理由；只有需要作决定时才放决策卡。
3. **写稿。** 使用 MCP 前读[共用读写协议](../artifacts-canvas/references/authoring.md)。新稿以 `core/document` 为根和焦点，按阅读顺序给子块设置 `parentId` 和 `rank`，正文写在 `core/prose` 的 `props.text`。其他块确认支持 `doc`。续改先对照同版 graph 与 outline。非空根 `props.markdown` 若在大纲 `blocks` 里单列为根块，就是独立正文，部分重合也要保留。与全部有序子块或正文子块拼接等价的旧镜像不单列，只改对应子块，由服务清理失效镜像。保留原块 ID。
4. **验收。** 用 `entity_query({spaceId,view:"outline",revision:rev})` 核对根、顺序、预览和版本链接。再对照同版 graph 检查全文、数字、图表、问题和选项。能独立读懂、结论有据、待决项可回答再交付。只有另获送审授权才进入[评审流程](references/review.md)。

新稿的 `initialGraph` 示例，变量替换为本次内容；只读简报去掉最后一项：

```js
{
  focusEntityId: "brief",
  entities: [
    { id: "brief", type: "core/document", props: { title, conclusion, impact, unverified } },
    { id: "body", parentId: "brief", rank: 1, type: "core/prose",
      props: { blockType: "paragraph", text: evidence } },
    { id: "choice", parentId: "brief", rank: 2, type: "core/decision",
      props: { title: question, decisionPrompt: question, options: [
        { id: "a", label: optionA, summary: costA, recommended: true },
        { id: "b", label: optionB, summary: costB }
      ] } }
  ]
}
```
