---
name: artifacts-live
description: 在叠作 Foldwork 制作需自定义计算、跨图联动或实时订阅的微应用，调试 TSX、HTML、SVG 作品或注册沙箱插件。
---

# 只为需要运行的部分写代码

1. **界定交互。** 说清输入、动作和可观察结果。若[现成元素](../artifacts-canvas/references/elements.md)能完成，例如勾任务、搜索资料表、切换图表系列或比较方案，转[画布](../artifacts-canvas/SKILL.md)。用户指定运行形式或续改已有应用时保留其选择。
2. **划定范围。** 把必须共享计算或状态的部分放在同一个 `core/micro-app`，说明、依据、静态指标留作可编辑元素。只有成果本身是运行工具时才让应用占整件作品。明确要求跨作品复用实体类型时，按[注册插件](references/plugin.md)处理。
3. **实现并检查。** 使用 MCP 前读[共用读写协议](../artifacts-canvas/references/authoring.md)。用 `plugin_catalog({workspaceId,type:"core/micro-app",includeSdk:true})` 核对 `plugin.typeDef.examples` 和 `sdkDeclarations`。按[运行约定](references/runtime.md)编写，优先让核心操作无需宿主也可验证。用 `plugin_catalog({workspaceId,type:"core/micro-app",checkCode:{runtime,code,css,js}})` 检查完整源码，修复 error，逐条判断 warning。
4. **保存与验收。** 新建时将已检查的 `{title,runtime,code,css,js}` 及必要数据声明写入应用 props；续改按持久实体 ID 只改差异。回读核对实际源码、数据声明、焦点和周边元素。获准运行验证时检查一组已知输入的结果、边界输入和无数据状态。分别报告静态检查、实际运行、状态持久化和数据授权的验证范围。
