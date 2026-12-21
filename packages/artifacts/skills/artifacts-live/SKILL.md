---
name: artifacts-live
description: 在叠作 Foldwork 创建或调试 TSX 微应用、HTML 原型、SVG 图形、实时仪表盘，或注册沙箱插件。
---

# 交付可运行的微应用

单件作品用 `core/micro-app`。只有多个作品需要共用一套实体类型、属性和选择器时，才注册插件。通过 Foldwork MCP 操作，读取需要 `mcp` 和 `artifact:read`，保存另需 `artifact:write`。

## 选模板并检查源码

1. 用 `workspace_list({})` 选择工作区。已有作品先 `entity_query({spaceId})`，记录目标实体、`rev` 和 `frozen`。已冻结则停止改写，需要另起草稿时创建新作品。
2. 调用 `plugin_catalog({workspaceId,type:"core/micro-app",includeSdk:true})`。从 `plugin.typeDef.examples` 选接近的整套属性。迭代容量演示本地计算，项目雷达演示宿主数据，预算分配演示 HTML，交付路线图演示 SVG。`sdkDeclarations` 是当前服务支持的类型声明。
3. 将完整源码交给 `plugin_catalog({type:"core/micro-app",checkCode:{runtime,code,css,js}})`。按 `diagnostics` 的行列修复 error，检查 warning。该调用只做静态检查，不能据此宣称实际运行、持久化或宿主授权成功。

## 运行约定

- `runtime:"react-tsx"` 的 `code` 为单文件源码，默认导出组件。依赖只用 `dsh/canvas`、`react`、`lucide-react`。不要打包、引入 CDN、访问父窗口或直接联网。用稳定键调用 `useCanvasState`，不要把状态写回源码。
- 宿主数据用 `useHostData`，例如 `useHostData("project.tasks")`；文件用 `useCanvasFile` 或 `useCanvasGlob`。分别呈现加载、无权限、空数据与失败。没有宿主或公开分享时保留可用的独立视图，示例数据明确标示，不能当成实测结果。
- 订阅宿主数据时在 props 加 `dataSources:[{key:"project.tasks",purpose:"汇总任务",scope:"当前项目任务列表",optional:true}]`。只申请必要的完整键，范围说明不等于字段过滤。等待、过期、拒绝或断开时不要把旧数据当作实时结果。
- 本地工具列表含 `artifact_render` 且用户允许浏览器验收时，用 `artifact_render({spaceId,rev,view:"run",expect:"应用中应显示的文字"})` 检查真实运行画面。只读版本不连接私有数据，不能据此声称实时授权通过。
- 宿主操作由用户点击触发。仅使用当前宿主授权的操作；受限操作保留宿主确认，不要自动运行。预览、确认和提示可用 `useCanvasHostBridge()`。关闭或取消时不写入。
- HTML 放在 `code`，样式放在 `css`，脚本放在 `js`。从 `window.__ARTIFACT_STATE__` 恢复状态，通过 `window.artifactHost.setState({key:value})` 保存。SVG 用独立 `<svg>` 和 `viewBox`。切换运行时一并替换或清空旧的 `css`、`js`。
- 源码、属性和 `props.state` 初值是作品内容，勿写入凭据、私有文件、会话内容或宿主数据快照。Agent 的 `kv_store` 只支持共享键，需 `storage:read` 或 `storage:write`，显式指定 `spaceId,entityId,pluginId:"official/micro-app",scope:"shared"`。不可用它读取或覆盖用户私有状态。

## 保存完整作品

以下对象中的 `props` 是已检查的 `{title,runtime,code,css,js}`。每次逻辑写入生成新 `txId`，网络重试原样复用。

```js
artifact_mutate({
  workspaceId, title: props.title, txId,
  initialGraph: {
    focusEntityId: "app",
    entities: [{ id: "app", type: "core/micro-app", w: 760, h: 560, props }]
  }
})
```

用返回的 `entityIds.app` 定位应用，而非局部名 `app`。改现有应用用 `artifact_mutate({spaceId,baseRev:rev,txId,ops:[{op:"entity.props",id:entityId,set:props}]})`，保留无关属性。重新查询并核对版本、源码和焦点，交付返回的作品 URL 与实际验证范围。需要批注或送审时按 [奏折与送审](../artifacts-memorial/SKILL.md) 操作。

## 注册可复用插件

需 `plugin:manage`。用 `plugin_register({workspaceId,manifest,bundleHtml})` 提交 `apiVersion:1`、`runtime.kind:"sandbox"` 的清单与自包含实现。为每个类型声明属性契约、默认值、尺寸、投影、选择器和示例。只申请必要能力。插件用 `window.SeefsPlugin`，与微应用 SDK 分开。返回 `pending-approval` 时等待所有者批准；仅在 `plugin_catalog` 确认为 active 后创建实例。
