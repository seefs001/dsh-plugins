# 运行约定

按当前 SDK 和模板选一个运行时。切换时一并替换或清空旧 css 和 js。源码、属性和初始状态只放可随作品交付的内容，凭据、私有文件和宿主数据快照留在作品之外。

- **react-tsx**：code 为单文件默认导出组件。依赖限 `dsh/canvas`、`react`、`lucide-react`。保持沙箱隔离，使用 SDK 取数，不引入 CDN、直接联网或访问父窗口。用稳定键调用 `useCanvasState`，运行状态与源码分开。
- **html**：标记写 code，样式写 css，脚本写 js。从 `window.__ARTIFACT_STATE__` 恢复，通过 `window.artifactHost.setState({key:value})` 保存。
- **svg**：独立 `<svg>` 带 viewBox，核对缩放后的可读性。

## 需要外部数据时

用 `useHostData`、`useCanvasFile` 或 `useCanvasGlob`。把实际使用的完整键声明在 props，例如 `dataSources:[{key:"project.tasks",purpose:"汇总任务",scope:"当前项目任务列表",optional:true}]`。范围说明不等于字段过滤。只申请必要数据。

区分加载中、尚未授权、空数据和来源失败。授权过期、拒绝或断开后明确停止实时展示。无宿主和公开分享时提供独立视图，演示数据清楚标注。宿主操作只响应用户点击，用 `useCanvasHostBridge()` 保留预览和确认，取消或关闭不写入。

Agent 需访问共享状态时用 `kv_store`，需 `storage:read` 或 `storage:write`，显式指定 `spaceId,entityId,pluginId:"official/micro-app",scope:"shared"`。用户私有状态不在操作范围。
